from fastapi import APIRouter

health_router = APIRouter(tags=["/health"])


@health_router.get("/ping")
async def ping() -> dict[str, str]:
    return {"status": "ok"}
