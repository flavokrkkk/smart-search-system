from collections.abc import Sequence
from typing import TypeGuard, cast

from pydantic import ValidationError
from qdrant_client import AsyncQdrantClient
from qdrant_client.http import models

from tender_ml.core.config import (
    DEFAULT_QDRANT_COLLECTION,
    DEFAULT_QDRANT_HOST,
    DEFAULT_QDRANT_PORT,
)

from .qdrant_models import (
    QdrantDenseSearchMatch,
    QdrantSearchMatch,
    QdrantSearchResultPayload,
    QdrantVectorRecord,
)


class QdrantClientError(RuntimeError):
    """Raised when Qdrant is unavailable or returns an invalid response."""


class QdrantAsyncClient:
    def __init__(
        self,
        host: str = DEFAULT_QDRANT_HOST,
        port: int = DEFAULT_QDRANT_PORT,
        collection_name: str = DEFAULT_QDRANT_COLLECTION,
        timeout: int = 30,
    ) -> None:
        self._host = host
        self._port = port
        self._collection_name = collection_name
        self._client = AsyncQdrantClient(
            host=host,
            port=port,
            timeout=timeout,
            prefer_grpc=False,
        )

    @property
    def collection_name(self) -> str:
        return self._collection_name

    @staticmethod
    def _is_dense_float_vector(value: object) -> TypeGuard[list[float]]:
        if not isinstance(value, list):
            return False

        typed_value = cast(list[object], value)
        return all(isinstance(item, float) for item in typed_value)

    @staticmethod
    def _extract_dense_vector(point_vector: object) -> list[float] | None:
        if QdrantAsyncClient._is_dense_float_vector(point_vector):
            return point_vector

        if isinstance(point_vector, dict):
            # This collection uses unnamed dense vectors, but guard against
            # named-vector responses and ignore non-dense vector types.
            nested_vector: object | None = None
            named_vectors = cast(dict[str, object], point_vector)
            for candidate in named_vectors.values():
                nested_vector = candidate
                break

            if QdrantAsyncClient._is_dense_float_vector(nested_vector):
                return nested_vector

        return None

    async def _get_collection_vector_size(self) -> int:
        try:
            collection_info = await self._client.get_collection(self._collection_name)
        except Exception as exc:
            msg = f"Failed to inspect Qdrant collection {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

        stored_vectors = collection_info.config.params.vectors
        stored_vector_size = getattr(stored_vectors, "size", None)
        if stored_vector_size is None:
            msg = f"Collection {self._collection_name} has unsupported vector configuration"
            raise QdrantClientError(msg)

        return stored_vector_size

    async def ensure_collection(self, vector_size: int) -> str:
        if vector_size <= 0:
            msg = "vector_size must be greater than 0"
            raise QdrantClientError(msg)

        try:
            collection_exists = await self._client.collection_exists(self._collection_name)
        except Exception as exc:
            msg = f"Failed to reach Qdrant at {self._host}:{self._port}: {exc}"
            raise QdrantClientError(msg) from exc

        if not collection_exists:
            try:
                await self._client.create_collection(
                    collection_name=self._collection_name,
                    vectors_config=models.VectorParams(
                        size=vector_size,
                        distance=models.Distance.COSINE,
                    ),
                    # Keep the index practical for a single-node collection with
                    # hundreds of thousands of vectors.
                    hnsw_config=models.HnswConfigDiff(
                        m=32,
                        ef_construct=256,
                    ),
                    optimizers_config=models.OptimizersConfigDiff(
                        indexing_threshold=20_000,
                        memmap_threshold=20_000,
                    ),
                    on_disk_payload=True,
                )
            except Exception as exc:
                msg = f"Failed to create Qdrant collection {self._collection_name}: {exc}"
                raise QdrantClientError(msg) from exc
        else:
            stored_vector_size = await self._get_collection_vector_size()
            if stored_vector_size != vector_size:
                msg = (
                    f"Collection {self._collection_name} already exists with vector_size="
                    f"{stored_vector_size}, expected {vector_size}"
                )
                raise QdrantClientError(msg)

        try:
            await self._client.create_payload_index(
                collection_name=self._collection_name,
                field_name="nm_id",
                field_schema=models.PayloadSchemaType.INTEGER,
            )
        except Exception as exc:
            msg = f"Failed to create nm_id index for {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

        return self._collection_name

    async def insert_vector(
        self,
        nm_id: int,
        vector: Sequence[float],
    ) -> None:
        vector_values = list(vector)
        if not vector_values:
            msg = "vector must not be empty"
            raise QdrantClientError(msg)

        await self.ensure_collection(vector_size=len(vector_values))

        stored_vector_size = await self._get_collection_vector_size()
        if len(vector_values) != stored_vector_size:
            msg = (
                f"Vector size mismatch for collection {self._collection_name}: "
                f"received {len(vector_values)}, expected {stored_vector_size}"
            )
            raise QdrantClientError(msg)

        point = models.PointStruct(
            id=nm_id,
            vector=vector_values,
            payload={"nm_id": nm_id},
        )

        try:
            await self._client.upsert(
                collection_name=self._collection_name,
                points=[point],
                wait=True,
            )
        except Exception as exc:
            msg = f"Failed to upsert vector for nm_id={nm_id} into {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

    async def insert_vectors(self, records: Sequence[QdrantVectorRecord]) -> None:
        point_records = list(records)
        if not point_records:
            return

        vector_size = len(point_records[0].vector)
        await self.ensure_collection(vector_size=vector_size)

        stored_vector_size = await self._get_collection_vector_size()
        points: list[models.PointStruct] = []
        for record in point_records:
            vector_values = list(record.vector)
            if len(vector_values) != stored_vector_size:
                msg = (
                    f"Vector size mismatch for collection {self._collection_name}: "
                    f"received {len(vector_values)}, expected {stored_vector_size}"
                )
                raise QdrantClientError(msg)

            points.append(
                models.PointStruct(
                    id=record.nm_id,
                    vector=vector_values,
                    payload={"nm_id": record.nm_id},
                )
            )

        try:
            await self._client.upsert(
                collection_name=self._collection_name,
                points=points,
                wait=True,
            )
        except Exception as exc:
            msg = f"Failed to batch upsert vectors into {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

    async def search_nm_ids(
        self,
        query_vector: Sequence[float],
        limit: int = 20,
    ) -> list[QdrantSearchMatch]:
        vector_values = list(query_vector)
        if not vector_values:
            msg = "query_vector must not be empty"
            raise QdrantClientError(msg)
        if limit <= 0:
            msg = "limit must be greater than 0"
            raise QdrantClientError(msg)

        stored_vector_size = await self._get_collection_vector_size()
        if len(vector_values) != stored_vector_size:
            msg = (
                f"Query vector size mismatch for collection {self._collection_name}: "
                f"received {len(vector_values)}, expected {stored_vector_size}"
            )
            raise QdrantClientError(msg)

        try:
            response = await self._client.query_points(
                collection_name=self._collection_name,
                query=vector_values,
                limit=min(limit, 20),
                with_payload=["nm_id"],
                with_vectors=False,
            )
        except Exception as exc:
            msg = f"Failed to search vectors in {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

        matches: list[QdrantSearchMatch] = []
        for point in response.points:
            payload = point.payload
            if payload is None:
                continue

            try:
                parsed_payload = QdrantSearchResultPayload.model_validate(payload)
            except ValidationError:
                continue

            matches.append(QdrantSearchMatch(nm_id=parsed_payload.nm_id, score=point.score))

        return matches

    async def dense_search(
        self,
        query_vector: Sequence[float],
        limit: int = 20,
    ) -> list[QdrantDenseSearchMatch]:
        vector_values = list(query_vector)
        if not vector_values:
            msg = "query_vector must not be empty"
            raise QdrantClientError(msg)
        if limit <= 0:
            msg = "limit must be greater than 0"
            raise QdrantClientError(msg)

        stored_vector_size = await self._get_collection_vector_size()
        if len(vector_values) != stored_vector_size:
            msg = (
                f"Query vector size mismatch for collection {self._collection_name}: "
                f"received {len(vector_values)}, expected {stored_vector_size}"
            )
            raise QdrantClientError(msg)

        try:
            response = await self._client.query_points(
                collection_name=self._collection_name,
                query=vector_values,
                limit=limit,
                with_payload=["nm_id"],
                with_vectors=True,
            )
        except Exception as exc:
            msg = f"Failed to search vectors in {self._collection_name}: {exc}"
            raise QdrantClientError(msg) from exc

        matches: list[QdrantDenseSearchMatch] = []
        for point in response.points:
            payload = point.payload
            if payload is None:
                continue

            try:
                parsed_payload = QdrantSearchResultPayload.model_validate(payload)
            except ValidationError:
                continue

            embedding_vector = self._extract_dense_vector(point.vector)
            if embedding_vector is None:
                continue

            matches.append(
                QdrantDenseSearchMatch(
                    nm_id=parsed_payload.nm_id,
                    embedding_vector=embedding_vector,
                    relevance_score=point.score,
                )
            )

        return matches
