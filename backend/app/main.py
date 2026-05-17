from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from .models import models, database
from .routers import posts, comments, analytics, auth, auth_authority, maps, video
from .core.config import Settings
import os
import logging
from datetime import datetime
from pathlib import Path

# Initialize configuration
settings = Settings()

# Setup logging
import json
import uuid
import time
from fastapi import Request

class JsonFormatter(logging.Formatter):
    def format(self, record):
        log_record = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": record.levelname,
            "name": record.name,
            "message": record.getMessage(),
        }
        if hasattr(record, "request_id"):
            log_record["request_id"] = record.request_id
        if record.exc_info:
            log_record["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_record)

if settings.LOG_STRUCTURED:
    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter())
    logging.root.handlers = [handler]
    logging.root.setLevel(getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
else:
    logging.basicConfig(
        level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )

logger = logging.getLogger(__name__)

# Create required directories
required_dirs = [
    settings.UPLOAD_DIR,
    "data",
    "logs"
]
for dir_path in required_dirs:
    Path(dir_path).mkdir(parents=True, exist_ok=True)

# Create database tables
logger.info("Initializing database...")

models.Base.metadata.create_all(bind=database.engine)
logger.info("Database initialized successfully")

# FastAPI Application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Professional Civic Issue Reporting & Resolution Platform",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# ===== MIDDLEWARE CONFIGURATION =====

# CORS Configuration
cors_origins = settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"]
if not settings.DEBUG:
    cors_origins = [origin for origin in cors_origins if origin != "*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    max_age=3600
)

# Request ID & Logging Middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    # Set request_id in context or logger if using a structlog/contextvars approach
    # For simplicity, we just log it here
    start_time = time.time()
    
    # Very basic way to inject request_id into standard logging:
    old_factory = logging.getLogRecordFactory()
    def record_factory(*args, **kwargs):
        record = old_factory(*args, **kwargs)
        record.request_id = request_id
        return record
    logging.setLogRecordFactory(record_factory)
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    response.headers["X-Request-ID"] = request_id
    
    # Log the completion (don't pass request_id in extra, it's already in the log record via the factory)
    logger.info(
        f"Request {request.method} {request.url.path} completed in {process_time:.3f}s with status {response.status_code}",
        extra={"path": request.url.path, "method": request.method, "status_code": response.status_code, "duration": process_time}
    )
    
    # Restore factory to avoid cross-request contamination in async (though contextvars is better for prod)
    logging.setLogRecordFactory(old_factory)
    
    return response

# Rate limiting (before other middleware that might short-circuit)
if getattr(settings, "RATE_LIMIT_ENABLED", True):
    try:
        from .core.rate_limit import InMemoryRateLimitMiddleware
        app.add_middleware(
            InMemoryRateLimitMiddleware,
            requests_per_minute=getattr(settings, "RATE_LIMIT_PER_MINUTE", 60),
            auth_requests_per_minute=getattr(settings, "RATE_LIMIT_AUTH_PER_MINUTE", 10),
            enabled=True,
        )
    except Exception as e:
        logger.warning(f"Rate limit middleware not loaded: {e}")

# Trusted Hosts Middleware
if not settings.DEBUG:
    allowed_hosts = ["localhost", "127.0.0.1", "civica.local"]
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts)


# ===== EXCEPTION HANDLERS =====

@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    """Professional HTTP exception handling"""
    detail = exc.detail
    if isinstance(detail, dict):
        body = {"error": True, "status_code": exc.status_code, "timestamp": datetime.utcnow().isoformat(), **detail}
    else:
        body = {"error": True, "message": detail, "status_code": exc.status_code, "timestamp": datetime.utcnow().isoformat()}
    return JSONResponse(status_code=exc.status_code, content=body)

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Professional general exception handling"""
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    if settings.DEBUG:
        raise exc
    return JSONResponse(
        status_code=500,
        content={
            "error": True,
            "message": "Internal server error",
            "detail": str(exc) if settings.DEBUG else "Check server logs",
            "status_code": 500,
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# ===== STATIC FILES & UPLOADS =====

# Mount uploads directory for serving images, videos, audio
upload_dir = Path(settings.UPLOAD_DIR)
upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# ===== ROUTER REGISTRATION =====

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(auth_authority.router, prefix="/api/authority", tags=["Authority"])
app.include_router(posts.router, prefix="/api/posts", tags=["Posts"])
app.include_router(comments.router, prefix="/api/comments", tags=["Comments"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(maps.router, prefix="/api/maps", tags=["Maps"])
app.include_router(video.router, prefix="/api/video", tags=["Video"])

# ===== HEALTH CHECK ENDPOINTS =====

@app.get("/api", tags=["Root"])
def read_root():
    """API Root endpoint"""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "healthy",
        "environment": settings.DEBUG and "development" or "production",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint for monitoring"""
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/api/status", tags=["Status"])
def get_status():
    """Detailed status endpoint with dependency checks for reliability."""
    db_status = "connected"
    try:
        from .models import database, models
        db = database.SessionLocal()
        try:
            db.query(models.Issue).limit(1).first()
        finally:
            db.close()
    except Exception as e:
        db_status = f"error: {str(e)}"
    return {
        "status": "operational" if db_status == "connected" else "degraded",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": db_status,
        "features": {
            "ai_detection": settings.AI_DETECTION_ENABLED,
            "video_processing": settings.VIDEO_ENABLED,
            "google_maps": settings.GOOGLE_MAPS_ENABLED,
            "speech_recognition": settings.SPEECH_SERVICE,
            "duplicate_detection": getattr(settings, "DUPLICATE_DETECTION_ENABLED", True),
            "blockchain_hash": getattr(settings, "BLOCKCHAIN_HASH_ENABLED", True),
        },
        "timestamp": datetime.utcnow().isoformat()
    }

# ===== FRONTEND SPA (Vite build) =====

# Serve the built React app (if present) so that frontend and backend share one origin.
BASE_DIR = Path(__file__).resolve().parents[3]
FRONTEND_DIST = BASE_DIR / "Enterprise GovTech SaaS Platform" / "dist"

if FRONTEND_DIST.exists():
    # Serve static assets (Vite outputs them under /assets by default)
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str):
        """
        Catch-all route that serves the SPA index.html for non-API paths.
        API routes continue to work under /api/*.
        """
        index_file = FRONTEND_DIST / "index.html"
        if not index_file.exists():
            raise HTTPException(status_code=404, detail="Frontend build not found")
        return FileResponse(str(index_file))

# ===== STARTUP & SHUTDOWN EVENTS =====

@app.on_event("startup")
async def startup_event():
    """Application startup tasks"""
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Environment: {'Development' if settings.DEBUG else 'Production'}")
    logger.info(f"Database: {settings.DATABASE_URL}")
    logger.info(f"CORS Origins: {cors_origins}")
    logger.info("Application started successfully")

@app.on_event("shutdown")
async def shutdown_event():
    """Application shutdown tasks"""
    logger.info("Shutting down application")
    logger.info("Application shutdown complete")
