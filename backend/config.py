from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql://user:password@localhost/aiagent"
    
    # Redis
    redis_url: str = "redis://localhost:6379"
    
    # OpenAI
    openai_api_key: Optional[str] = None
    
    # Cohere
    cohere_api_key: Optional[str] = None
    
    # ChromaDB
    chroma_host: str = "localhost"
    chroma_port: int = 8000
    
    # Security
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # Application
    max_file_size: int = 100 * 1024 * 1024  # 100MB
    max_documents_per_agent: int = 1000
    default_chunk_size: int = 500
    chunk_overlap_percentage: float = 0.2
    
    class Config:
        env_file = ".env"


settings = Settings()
