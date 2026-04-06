from contextlib import asynccontextmanager

from fastapi import FastAPI

from tender_ml.infra.ollama import warmup_ollama_embedding_model
from tender_ml.infra.qdrant import warmup_qdrant_collection
from tender_ml.infra.spellcheck import load_default_spellchecker
from tender_ml.infra.tfidf import load_default_tfidf_index

from .routers import backend_router, health_router, qdrant_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    _ = app
    load_default_spellchecker()
    load_default_tfidf_index()
    await warmup_ollama_embedding_model()
    await warmup_qdrant_collection()

    yield


app = FastAPI(title="TenderHack ML Service", lifespan=lifespan)

app.include_router(health_router)
app.include_router(backend_router)
app.include_router(qdrant_router)
