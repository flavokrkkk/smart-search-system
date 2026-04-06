from collections.abc import Sequence

import ollama

from tender_ml.core.config import DEFAULT_EMBEDDING_MODEL, DEFAULT_OLLAMA_BASE_URL


class OllamaClientError(RuntimeError):
    """Raised when the Ollama API returns an invalid or failed response."""


class OllamaAsyncClient:
    def __init__(
        self,
        base_url: str = DEFAULT_OLLAMA_BASE_URL,
        model: str = DEFAULT_EMBEDDING_MODEL,
        timeout: float = 30.0,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._model = model
        self._client = ollama.AsyncClient(host=self._base_url, timeout=timeout)

    async def embed(self, text: str) -> list[float]:
        try:
            response = await self._client.embed(model=self._model, input=text)
        except ollama.ResponseError as exc:
            msg = f"Ollama returned an API error: {exc}"
            raise OllamaClientError(msg) from exc
        except ollama.RequestError as exc:
            msg = f"Failed to reach Ollama at {self._base_url}: {exc}"
            raise OllamaClientError(msg) from exc

        if len(response.embeddings) != 1:
            msg = f"Expected 1 embedding, received {len(response.embeddings)}"
            raise OllamaClientError(msg)

        return list(response.embeddings[0])

    async def embed_batch(self, texts: Sequence[str]) -> list[list[float]]:
        inputs = list(texts)
        if not inputs:
            return []

        try:
            response = await self._client.embed(model=self._model, input=inputs)
        except ollama.ResponseError as exc:
            msg = f"Ollama returned an API error: {exc}"
            raise OllamaClientError(msg) from exc
        except ollama.RequestError as exc:
            msg = f"Failed to reach Ollama at {self._base_url}: {exc}"
            raise OllamaClientError(msg) from exc

        if len(response.embeddings) != len(inputs):
            msg = f"Expected {len(inputs)} embeddings, received {len(response.embeddings)}"
            raise OllamaClientError(msg)

        return [list(embedding) for embedding in response.embeddings]
