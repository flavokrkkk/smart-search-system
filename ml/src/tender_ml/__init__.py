import uvicorn

from tender_ml.core.logging import configure_logging


def main() -> None:
    configure_logging()
    uvicorn.run("tender_ml.web.app:app", host="0.0.0.0", port=8000, reload=True)
