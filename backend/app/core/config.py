from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "IRIS LMPC Compliance API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+psycopg://iris:iris_secret@localhost:5432/iris_lmpc"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        """Normalize postgres:// or postgresql:// URLs (e.g. Render) for psycopg3."""
        if isinstance(value, str):
            if value.startswith("postgres://"):
                return "postgresql+psycopg://" + value[len("postgres://"):]
            if value.startswith("postgresql://"):
                return "postgresql+psycopg://" + value[len("postgresql://"):]
        return value
    REDIS_URL: str = "redis://localhost:6379/0"

    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin123"
    MINIO_BUCKET: str = "iris-evidence"
    MINIO_SECURE: bool = False
    STORAGE_BACKEND: str = "minio"  # "minio" or "local"
    LOCAL_STORAGE_DIR: str = "./storage_data"

    MAX_UPLOAD_IMAGES: int = 8
    MAX_IMAGE_SIZE_BYTES: int = 15 * 1024 * 1024
    MIN_PASSING_FRAMES: int = 6

    # Stage 1 Image Quality Gate (scale-invariant tiled blur & glare bounds)
    BLUR_REFERENCE_WIDTH_PX: int = 1000
    BLUR_PATCH_GRID_SIZE: int = 8
    BLUR_PATCH_PERCENTILE: float = 85.0
    BLUR_HARD_THRESHOLD: float = 25.0
    BLUR_SOFT_THRESHOLD: float = 100.0

    CORS_ORIGINS: str = (
        "http://localhost:3000,http://localhost:5173,"
        "http://127.0.0.1:3000,http://127.0.0.1:5173,"
        "http://localhost,https://localhost,capacitor://localhost"
    )

    JWT_SECRET_KEY: str = "dev-super-secret-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120


settings = Settings()
