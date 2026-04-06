import ollama

from tender_ml.core.config import DEFAULT_EMBEDDING_MODEL, DEFAULT_OLLAMA_BASE_URL

from .ollama_client import OllamaClientError


async def warmup_ollama_embedding_model(
    base_url: str = DEFAULT_OLLAMA_BASE_URL,
    model: str = DEFAULT_EMBEDDING_MODEL,
) -> bool:
    client = ollama.AsyncClient(host=base_url.rstrip("/"))

    try:
        await client.pull(model=model, stream=False)
        await client.embed(model=model, input="warmup", keep_alive=-1)
    except ollama.ResponseError as exc:
        msg = f"Ollama warmup failed for model {model}: {exc}"
        raise OllamaClientError(msg) from exc
    except ollama.RequestError as exc:
        msg = f"Failed to reach Ollama at {base_url}: {exc}"
        raise OllamaClientError(msg) from exc

    return True
