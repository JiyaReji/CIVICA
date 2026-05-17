"""
Configuration Management for Civica Platform
Centralized configuration for all services and features
"""
from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache
import os as _os

class Settings(BaseSettings):
    """Application settings with environment variable support"""
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )
    
    # Application
    APP_NAME: str = "Civica Backend API"
    APP_VERSION: str = "2.0.0"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "sqlite:///./civica.db"
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # CORS
    CORS_ORIGINS: str = "*"
    
    # File Upload
    UPLOAD_DIR: str = "uploads"
    MAX_IMAGE_SIZE_MB: int = 10
    MAX_AUDIO_SIZE_MB: int = 20
    MAX_VIDEO_SIZE_MB: int = 100
    
    # Google Maps & AI
    GOOGLE_MAPS_API_KEY: Optional[str] = None
    GOOGLE_MAPS_ENABLED: bool = False
    GOOGLE_API_KEY: Optional[str] = None  # For Gemini / Generative AI
    
    # Speech-to-Text
    SPEECH_SERVICE: str = "whisper"  # whisper, google_cloud, azure
    GOOGLE_CLOUD_CREDENTIALS_PATH: Optional[str] = None
    AZURE_SPEECH_KEY: Optional[str] = None
    AZURE_SPEECH_REGION: Optional[str] = None
    WHISPER_MODEL_SIZE: str = "base"  # tiny, base, small, medium, large
    
    # Language Support (comma-separated string from .env, e.g. "en,hi,ml")
    SUPPORTED_LANGUAGES: str = "en,hi,ml"
    DEFAULT_LANGUAGE: str = "en"

    @property
    def supported_languages_list(self) -> list:
        return [lang.strip() for lang in self.SUPPORTED_LANGUAGES.split(",")]
    
    # AI Image Detection
    AI_DETECTION_ENABLED: bool = True
    AI_DETECTION_THRESHOLD: float = 0.7
    AI_DETECTION_LOG_ALL: bool = True
    AI_DETECTION_STRICT_MODE: bool = False  # If True, reject on any suspicion
    
    # Video Processing
    VIDEO_ENABLED: bool = True
    MAX_VIDEO_DURATION_SECONDS: int = 120
    VIDEO_FRAMES_PER_SECOND: int = 1
    MAX_FRAMES_PER_VIDEO: int = 30
    VIDEO_PROCESSING_TIMEOUT: int = 300  # seconds
    
    # Object Detection
    YOLO_MODEL_PATH: str = "yolov8n.pt"
    YOLO_CONFIDENCE_THRESHOLD: float = 0.25
    YOLO_IOU_THRESHOLD: float = 0.45
    
    # NLP
    NLP_CONFIDENCE_THRESHOLD: float = 0.6
    NER_MODEL: str = "en_core_web_sm"  # spaCy model
    
    # Async Processing
    CELERY_BROKER_URL: Optional[str] = None
    CELERY_RESULT_BACKEND: Optional[str] = None
    REDIS_URL: Optional[str] = None
    ENABLE_BACKGROUND_TASKS: bool = True
    
    # Email
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAIL_FROM: str = "noreply@civica.gov.in"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_AUTH_PER_MINUTE: int = 10  # Stricter for login/signup

    # Duplicate complaint detection (same location + issue type)
    DUPLICATE_DETECTION_ENABLED: bool = True
    DUPLICATE_RADIUS_KM: float = 0.5
    DUPLICATE_LOOKBACK_DAYS: int = 30
    DUPLICATE_SAME_ISSUE_TYPE_ONLY: bool = True

    # Audit: rejected media (fake / malicious content)
    MEDIA_AUDIT_LOG_REJECTIONS: bool = True

    # Urgency scoring audit
    URGENCY_AUDIT_LOG_ENABLED: bool = True

    # Blockchain (hash storage; chain write is optional)
    BLOCKCHAIN_HASH_ENABLED: bool = True
    BLOCKCHAIN_RETRY_ATTEMPTS: int = 3
    BLOCKCHAIN_RETRY_DELAY_SECONDS: float = 2.0

    # Voice processing
    VOICE_TRANSCRIPTION_RETRY_ATTEMPTS: int = 2
    VOICE_FALLBACK_ON_FAILURE: bool = True

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FILE: Optional[str] = None
    LOG_STRUCTURED: bool = False  # If True, output JSON logs for audit

@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()

# Convenience function
def get_upload_dir() -> Path:
    """Get upload directory path"""
    settings = get_settings()
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(exist_ok=True)
    return upload_dir

def validate_configuration():
    """Validate critical configuration settings"""
    settings = get_settings()
    errors = []
    
    # Check Google Maps
    if settings.GOOGLE_MAPS_ENABLED and not settings.GOOGLE_MAPS_API_KEY:
        errors.append("Google Maps is enabled but GOOGLE_MAPS_API_KEY is not set")
    
    # Check Speech Service
    if settings.SPEECH_SERVICE == "google_cloud" and not settings.GOOGLE_CLOUD_CREDENTIALS_PATH:
        errors.append("Google Cloud Speech selected but credentials path not set")
    
    if settings.SPEECH_SERVICE == "azure" and (not settings.AZURE_SPEECH_KEY or not settings.AZURE_SPEECH_REGION):
        errors.append("Azure Speech selected but key or region not set")
    
    # Check file size limits
    if settings.MAX_VIDEO_SIZE_MB > 500:
        errors.append("MAX_VIDEO_SIZE_MB is too large (>500MB), may cause memory issues")
    
    if errors:
        print("⚠️  Configuration Warnings:")
        for error in errors:
            print(f"  - {error}")
        return False
    
    print("✅ Configuration validated successfully")
    return True

if __name__ == "__main__":
    # Test configuration
    settings = get_settings()
    print(f"App: {settings.APP_NAME} v{settings.APP_VERSION}")
    print(f"Speech Service: {settings.SPEECH_SERVICE}")
    print(f"AI Detection: {'Enabled' if settings.AI_DETECTION_ENABLED else 'Disabled'}")
    print(f"Video Processing: {'Enabled' if settings.VIDEO_ENABLED else 'Disabled'}")
    validate_configuration()
