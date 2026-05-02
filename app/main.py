from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from app.api import auth, meetings
from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.db.session import close_db
from app.utils.file_utils import ensure_upload_dir

configure_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_upload_dir()
    logger.info("MeetMind startup complete")
    yield
    await close_db()
    logger.info("MeetMind shutdown complete")


app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description="Zero-cost local-first AI meeting intelligence API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(meetings.router)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/health", tags=["System"])
async def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "cost_mode": "zero-required-cloud-spend",
    }


@app.get("/", include_in_schema=False)
async def root():
    return RedirectResponse(url="/docs")
