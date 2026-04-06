from tender_ml.core.config import DEFAULT_RETRIEVAL_QDRANT_COLLECTION
from tender_ml.infra.ollama import OllamaAsyncClient, OllamaClientError

from .qdrant_client import QdrantAsyncClient, QdrantClientError


async def warmup_qdrant_collection() -> str:
    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=DEFAULT_RETRIEVAL_QDRANT_COLLECTION)

    try:
        embedding = await ollama_client.embed("warmup")
    except OllamaClientError as exc:
        msg = f"Failed to infer embedding size for Qdrant collection setup: {exc}"
        raise QdrantClientError(msg) from exc

    return await qdrant_client.ensure_collection(vector_size=len(embedding))
