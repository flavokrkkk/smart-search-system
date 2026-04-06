from pathlib import Path
from typing import Any, cast

import pyarrow.parquet as pq  # pyright: ignore[reportMissingTypeStubs]
from pydantic import BaseModel, ConfigDict, ValidationError

from tender_ml.core.config import DEFAULT_CTE_DATA_DIR, DEFAULT_EMBED_BATCH_SIZE
from tender_ml.infra.ollama import OllamaAsyncClient, OllamaClientError

from .qdrant_client import QdrantAsyncClient, QdrantClientError
from .qdrant_models import QdrantVectorRecord


class CteUploadError(RuntimeError):
    """Raised when a parquet CTE upload cannot be processed."""


class CteParquetRow(BaseModel):
    model_config = ConfigDict(strict=True)

    nm_id: int
    product: str


async def upload_cte_file(filename: str, collection_name: str) -> int:
    file_path = _resolve_cte_path(filename)

    try:
        parquet_file = pq.ParquetFile(file_path)
    except Exception as exc:
        msg = f"Failed to open parquet file {file_path}: {exc}"
        raise CteUploadError(msg) from exc

    parquet_file_any = cast(Any, parquet_file)
    schema_names = cast(list[str], parquet_file_any.schema.names)
    if "nm_id" not in schema_names or "product" not in schema_names:
        msg = f"Parquet file {filename} must contain columns nm_id and product"
        raise CteUploadError(msg)

    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=collection_name)
    inserted_count = 0
    collection_ready = False

    try:
        batch_iterator = parquet_file_any.iter_batches(
            batch_size=DEFAULT_EMBED_BATCH_SIZE,
            columns=["nm_id", "product"],
        )
        for batch in batch_iterator:
            rows = cast(list[dict[str, object]], batch.to_pylist())
            validated_rows: list[CteParquetRow] = []
            for row in rows:
                try:
                    validated_rows.append(CteParquetRow.model_validate(row))
                except ValidationError as exc:
                    msg = f"Invalid row in {filename}: {exc}"
                    raise CteUploadError(msg) from exc

            if not validated_rows:
                continue

            nm_ids = [row.nm_id for row in validated_rows]
            products = [row.product for row in validated_rows]
            try:
                vectors = await ollama_client.embed_batch(products)
            except OllamaClientError as exc:
                msg = f"Failed to embed products from {filename}: {exc}"
                raise CteUploadError(msg) from exc

            if not vectors:
                continue

            if not collection_ready:
                try:
                    await qdrant_client.ensure_collection(vector_size=len(vectors[0]))
                except QdrantClientError as exc:
                    msg = f"Failed to initialize Qdrant collection for {filename}: {exc}"
                    raise CteUploadError(msg) from exc
                collection_ready = True

            records = [
                QdrantVectorRecord(
                    nm_id=nm_id,
                    vector=vector,
                )
                for nm_id, vector in zip(nm_ids, vectors, strict=True)
            ]

            try:
                await qdrant_client.insert_vectors(records)
            except QdrantClientError as exc:
                msg = f"Failed to upsert vectors from {filename}: {exc}"
                raise CteUploadError(msg) from exc

            inserted_count += len(records)
    except CteUploadError:
        raise
    except Exception as exc:
        msg = f"Unexpected failure while uploading {filename}: {exc}"
        raise CteUploadError(msg) from exc

    if inserted_count == 0:
        msg = f"Parquet file {filename} did not contain any rows to upload"
        raise CteUploadError(msg)

    return inserted_count


def _resolve_cte_path(filename: str) -> Path:
    if not filename:
        msg = "filename must not be empty"
        raise CteUploadError(msg)

    requested_path = Path(filename)
    if requested_path.name != filename or requested_path.suffix != ".parquet":
        msg = "filename must be a parquet file name inside cte_data, for example cte.parquet"
        raise CteUploadError(msg)

    file_path = Path(DEFAULT_CTE_DATA_DIR) / requested_path.name
    if not file_path.is_file():
        msg = f"File not found: {file_path}"
        raise CteUploadError(msg)

    return file_path
