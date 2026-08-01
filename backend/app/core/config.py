from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
from typing import List
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "CodeGuardian"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = "CHANGE_THIS_SECRET_KEY"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "https://*.vercel.app"
    ]
    
    # AI Providers
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    
    CEREBRAS_API_KEY: str = ""
    CEREBRAS_MODEL: str = "llama3.1-8b"
    
    SAMBANOVA_API_KEY: str = ""
    SAMBANOVA_MODEL: str = "Meta-Llama-3.1-8B-Instruct"
    
    AI_DEFAULT_PROVIDER: str = "groq"
    AI_REQUEST_TIMEOUT: int = 30
    AI_MAX_RETRIES: int = 3
    AI_ENABLE_FALLBACK: bool = True
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Database
    DATABASE_URL: str = "sqlite:///./codeguardian.db"
    
    # Environment
    ENVIRONMENT: str = "development"
    
    @field_validator("SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, v: str, info) -> str:
        if info.data.get("ENVIRONMENT") == "production" and v == "CHANGE_THIS_SECRET_KEY":
            raise ValueError("SECRET_KEY must be changed in production!")
        return v
        
    @field_validator("GROQ_API_KEY")
    @classmethod
    def validate_groq_key(cls, v: str) -> str:
        if not v or len(v) < 10:
            import warnings
            warnings.warn("GROQ_API_KEY is not set or invalid. Deep Analyzer features will fail.")
        return v
        
    @field_validator("CEREBRAS_API_KEY")
    @classmethod
    def validate_cerebras_key(cls, v: str) -> str:
        if not v or len(v) < 10:
            import warnings
            warnings.warn("CEREBRAS_API_KEY is not set or invalid. Code Generation features will fail.")
        return v
        
    @field_validator("SAMBANOVA_API_KEY")
    @classmethod
    def validate_sambanova_key(cls, v: str) -> str:
        if not v or len(v) < 10:
            import warnings
            warnings.warn("SAMBANOVA_API_KEY is not set or invalid. Chat Assistant features will fail.")
        return v

    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8", 
        case_sensitive=True, 
        extra="ignore"
    )

settings = Settings()
