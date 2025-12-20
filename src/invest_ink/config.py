"""
Configuration management for Invest-Ink.

Handles all environment variables and application settings with
sensible defaults for production use.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Project paths
    project_root: Path = Field(default_factory=lambda: Path(__file__).parent.parent.parent)
    data_dir: Path = Field(default_factory=lambda: Path(__file__).parent.parent.parent / "data")

    # Database
    database_url: str = "sqlite:///./data/invest_ink.db"

    # API Keys (all optional - app works without them but with reduced features)
    alpha_vantage_api_key: str | None = None
    polygon_api_key: str | None = None
    news_api_key: str | None = None
    finnhub_api_key: str | None = None

    # Application
    debug: bool = False
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    # Cache TTL (seconds)
    cache_ttl_quotes: int = 60  # Real-time quotes
    cache_ttl_historical: int = 3600  # Historical data (1 hour)
    cache_ttl_fundamentals: int = 86400  # Fundamentals (24 hours)

    # Risk Settings
    default_risk_free_rate: float = 0.05  # 5% annual
    max_position_size: float = 0.25  # Max 25% in single position
    default_confidence_threshold: float = 0.6  # 60% confidence for signals

    # Prediction Settings
    prediction_horizon_days: int = 30
    ensemble_models: str = "prophet,xgboost,random_forest,gradient_boosting"
    min_historical_days: int = 252  # 1 trading year

    # Signal thresholds
    strong_buy_threshold: float = 0.75
    buy_threshold: float = 0.60
    sell_threshold: float = 0.40
    strong_sell_threshold: float = 0.25

    # API Server
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    @property
    def ensemble_model_list(self) -> list[str]:
        """Parse ensemble models from comma-separated string."""
        return [m.strip() for m in self.ensemble_models.split(",")]

    def ensure_data_dir(self) -> Path:
        """Ensure data directory exists."""
        self.data_dir.mkdir(parents=True, exist_ok=True)
        return self.data_dir


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()

