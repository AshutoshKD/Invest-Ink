"""
Prediction data models.
"""

from dataclasses import dataclass, field
from datetime import date, datetime
from enum import Enum
from typing import Any


class PredictionConfidence(Enum):
    """Prediction confidence levels."""
    VERY_HIGH = "very_high"  # > 80%
    HIGH = "high"  # 60-80%
    MODERATE = "moderate"  # 40-60%
    LOW = "low"  # 20-40%
    VERY_LOW = "very_low"  # < 20%


class PredictionDirection(Enum):
    """Predicted price direction."""
    STRONG_UP = "strong_up"
    UP = "up"
    NEUTRAL = "neutral"
    DOWN = "down"
    STRONG_DOWN = "strong_down"


@dataclass
class ModelPrediction:
    """Prediction from a single model."""
    model_name: str
    predicted_price: float
    predicted_change_pct: float
    confidence: float  # 0-100
    direction: PredictionDirection
    features_used: list[str] = field(default_factory=list)
    model_accuracy: float = 0.0  # Historical accuracy on validation data


@dataclass
class PricePrediction:
    """Price prediction for a specific date."""
    date: date
    predicted_price: float
    lower_bound: float  # 95% confidence interval lower
    upper_bound: float  # 95% confidence interval upper
    confidence: float


@dataclass
class PredictionResult:
    """Comprehensive prediction result."""
    symbol: str
    current_price: float
    prediction_date: date
    horizon_days: int
    
    # Ensemble prediction (weighted average of all models)
    predicted_price: float
    predicted_change_pct: float
    predicted_direction: PredictionDirection
    
    # Confidence metrics
    confidence: float
    confidence_level: PredictionConfidence
    
    # Price range (95% confidence interval)
    price_lower_bound: float
    price_upper_bound: float
    
    # Individual model predictions
    model_predictions: list[ModelPrediction]
    
    # Time series predictions
    daily_predictions: list[PricePrediction]
    
    # Model agreement
    model_agreement: float  # Percentage of models agreeing on direction
    
    # Key factors
    bullish_factors: list[str]
    bearish_factors: list[str]
    
    # Risk metrics
    volatility_forecast: float  # Expected annualized volatility
    max_drawdown_risk: float  # Estimated max drawdown risk
    
    # Disclaimer
    disclaimer: str = (
        "DISCLAIMER: This prediction is based on historical data and statistical models. "
        "It is not financial advice and should not be used as the sole basis for investment decisions. "
        "Past performance does not guarantee future results. Always do your own research and consult "
        "with a qualified financial advisor."
    )
    
    generated_at: datetime = field(default_factory=datetime.now)


@dataclass
class BacktestResult:
    """Result of backtesting a prediction model."""
    model_name: str
    test_period_start: date
    test_period_end: date
    total_predictions: int
    
    # Accuracy metrics
    direction_accuracy: float  # % of correct direction predictions
    mean_absolute_error: float  # MAE in price
    mean_absolute_pct_error: float  # MAPE
    root_mean_squared_error: float  # RMSE
    
    # Profit metrics (if trading on signals)
    total_return: float
    sharpe_ratio: float
    max_drawdown: float
    win_rate: float
    
    # Confidence calibration
    confidence_calibration: float  # How well confidence matches actual accuracy

