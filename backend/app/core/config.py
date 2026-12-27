from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_MODELS = {"groq": "openai/gpt-oss-120b", "sambanova": "gpt-oss-120b"}


class Settings(BaseSettings):
    PROJECT_NAME: str = "CodeGuardian"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = "CHANGE_THIS_SECRET_KEY"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "https://*.vercel.app"
    ]
    
    # AI Providers
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = DEFAULT_MODELS["groq"]
    SAMBANOVA_API_KEY: str = ""
    SAMBANOVA_MODEL: str = DEFAULT_MODELS["sambanova"]
    AI_REQUEST_TIMEOUT: int = Field(30, ge=1, le=120)
    AI_CONCURRENCY: int = Field(2, ge=1, le=16)
    AI_ENABLE_FALLBACK: bool = True

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Database
    DATABASE_URL: str = "sqlite:///./codeguardian.db"
    
    # Environment
    ENVIRONMENT: str = "development"
    
    @model_validator(mode="after")
    def validate_secret_key(self):
        if (
            self.ENVIRONMENT.strip().lower() == "production"
            and self.SECRET_KEY.strip() in {"", "CHANGE_THIS_SECRET_KEY"}
        ):
            raise ValueError("Set a private SECRET_KEY in production")
        return self

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        env_file_encoding="utf-8", 
        case_sensitive=True, 
        extra="ignore"
    )

settings = Settings()
