"""
Invest-Ink REST API.

Provides HTTP endpoints for all investment analysis features.
"""

import logging
from datetime import datetime
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from invest_ink import __version__
from invest_ink.data.fetcher import data_fetcher
from invest_ink.analysis.technical import technical_analyzer
from invest_ink.analysis.fundamental import fundamental_analyzer
from invest_ink.analysis.sentiment import sentiment_analyzer
from invest_ink.prediction.engine import prediction_engine
from invest_ink.signals.generator import signal_generator
from invest_ink.risk.assessment import risk_assessor
from invest_ink.scanner.market import market_scanner, ScanCriteria, ScanType
from invest_ink.portfolio.manager import portfolio_manager
from invest_ink.portfolio.optimizer import portfolio_optimizer, OptimizationConstraints
from invest_ink.cache import cache, cache_key, CACHE_TTL

logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Invest-Ink API",
    description=(
        "Production-grade Investment Analysis API providing technical analysis, "
        "fundamental analysis, ML predictions, risk assessment, and trading signals.\n\n"
        "**DISCLAIMER**: This API is for informational purposes only. It does not "
        "constitute financial advice. Trading involves substantial risk of loss."
    ),
    version=__version__,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Response Models
class QuoteResponse(BaseModel):
    symbol: str
    name: str | None
    price: float
    change: float
    change_percent: float
    volume: int
    market_cap: float | None
    pe_ratio: float | None


class TechnicalResponse(BaseModel):
    symbol: str
    trend: str
    trend_strength: float
    overall_score: float
    confidence: float
    recommendation: str
    support_levels: list[float]
    resistance_levels: list[float]
    key_observations: list[str]


class FundamentalResponse(BaseModel):
    symbol: str
    valuation_rating: str
    quality_rating: str
    financial_health_rating: str
    overall_score: float
    fair_value_estimate: float | None
    upside_potential: float | None
    strengths: list[str]
    weaknesses: list[str]
    recommendation: str


class SignalResponse(BaseModel):
    symbol: str
    signal: str
    confidence: float
    composite_score: float
    target_price: float | None
    stop_loss: float | None
    upside_potential: float | None
    downside_risk: float | None
    risk_reward_ratio: float | None
    position_size_suggestion: float
    bullish_reasons: list[str]
    bearish_reasons: list[str]
    disclaimer: str


class PredictionResponse(BaseModel):
    symbol: str
    current_price: float
    predicted_price: float
    predicted_change_pct: float
    predicted_direction: str
    confidence: float
    price_lower_bound: float
    price_upper_bound: float
    model_agreement: float
    volatility_forecast: float
    disclaimer: str


class RiskResponse(BaseModel):
    symbol: str
    overall_risk_level: str
    overall_risk_score: float
    volatility_30d: float
    beta: float
    max_drawdown_1y: float
    sharpe_ratio: float
    var_95_daily: float
    suitable_for: list[str]
    warnings: list[str]
    recommendations: list[str]


class ScanResultResponse(BaseModel):
    symbol: str
    name: str | None
    price: float
    change_pct: float
    overall_score: float
    signal: str
    reasons: list[str]


class ScanResponse(BaseModel):
    scan_type: str
    total_scanned: int
    matches_found: int
    results: list[ScanResultResponse]


# Health check
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": __version__,
        "timestamp": datetime.now().isoformat(),
        "cache": "enabled" if cache.is_available() else "disabled",
    }


# Quote endpoints
@app.get("/quote/{symbol}", response_model=QuoteResponse, tags=["Data"])
async def get_quote(symbol: str):
    """Get real-time quote for a stock."""
    try:
        quote = data_fetcher.get_quote(symbol)
        return QuoteResponse(
            symbol=quote.symbol,
            name=quote.name,
            price=quote.price,
            change=quote.change,
            change_percent=quote.change_percent,
            volume=quote.volume,
            market_cap=quote.market_cap,
            pe_ratio=quote.pe_ratio,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Analysis endpoints
@app.get("/analyze/technical/{symbol}", response_model=TechnicalResponse, tags=["Analysis"])
async def analyze_technical(symbol: str):
    """Perform technical analysis on a stock."""
    try:
        # Check cache first
        key = cache_key("technical", symbol.upper())
        cached = cache.get(key)
        if cached:
            logger.info(f"Cache HIT: technical/{symbol}")
            return TechnicalResponse(**cached)
        
        logger.info(f"Cache MISS: technical/{symbol} - computing...")
        df = data_fetcher.get_dataframe(symbol, period="2y")
        analysis = technical_analyzer.analyze(df)
        analysis.symbol = symbol.upper()
        
        result = TechnicalResponse(
            symbol=analysis.symbol,
            trend=analysis.trend.value,
            trend_strength=analysis.trend_strength,
            overall_score=analysis.overall_score,
            confidence=analysis.confidence,
            recommendation=analysis.recommendation,
            support_levels=analysis.support_levels,
            resistance_levels=analysis.resistance_levels,
            key_observations=analysis.key_observations,
        )
        
        # Cache the result
        cache.set(key, result.model_dump(), CACHE_TTL["technical"])
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/analyze/fundamental/{symbol}", response_model=FundamentalResponse, tags=["Analysis"])
async def analyze_fundamental(symbol: str):
    """Perform fundamental analysis on a stock."""
    try:
        fundamentals = data_fetcher.get_fundamentals(symbol)
        analysis = fundamental_analyzer.analyze(fundamentals)
        
        return FundamentalResponse(
            symbol=analysis.symbol,
            valuation_rating=analysis.valuation_rating.value,
            quality_rating=analysis.quality_rating.value,
            financial_health_rating=analysis.financial_health_rating.value,
            overall_score=analysis.overall_score,
            fair_value_estimate=analysis.fair_value_estimate,
            upside_potential=analysis.upside_potential,
            strengths=analysis.strengths,
            weaknesses=analysis.weaknesses,
            recommendation=analysis.recommendation,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/analyze/sentiment/{symbol}", tags=["Analysis"])
async def analyze_sentiment(symbol: str):
    """Perform sentiment analysis on a stock."""
    try:
        analysis = sentiment_analyzer.analyze(symbol)
        
        return {
            "symbol": symbol.upper(),
            "overall_sentiment": analysis.overall_sentiment.value,
            "overall_score": analysis.overall_score,
            "confidence": analysis.confidence,
            "news_sentiment": analysis.news_sentiment,
            "market_sentiment": analysis.market_sentiment,
            "sentiment_trend": analysis.sentiment_trend,
            "key_themes": analysis.key_themes,
            "warnings": analysis.warnings,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Signal endpoint
@app.get("/signal/{symbol}", response_model=SignalResponse, tags=["Signals"])
async def get_signal(symbol: str):
    """Generate trading signal for a stock."""
    try:
        # Check cache first
        key = cache_key("signal", symbol.upper())
        cached = cache.get(key)
        if cached:
            logger.info(f"Cache HIT: signal/{symbol}")
            return SignalResponse(**cached)
        
        logger.info(f"Cache MISS: signal/{symbol} - computing...")
        signal = signal_generator.generate_signal(symbol, include_details=False)
        
        result = SignalResponse(
            symbol=signal.symbol,
            signal=signal.signal.value,
            confidence=signal.confidence,
            composite_score=signal.composite_score,
            target_price=signal.target_price,
            stop_loss=signal.stop_loss,
            upside_potential=signal.upside_potential,
            downside_risk=signal.downside_risk,
            risk_reward_ratio=signal.risk_reward_ratio,
            position_size_suggestion=signal.position_size_suggestion,
            bullish_reasons=signal.bullish_reasons,
            bearish_reasons=signal.bearish_reasons,
            disclaimer=signal.disclaimer,
        )
        
        # Cache the result
        cache.set(key, result.model_dump(), CACHE_TTL["signal"])
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Prediction endpoint
@app.get("/predict/{symbol}", response_model=PredictionResponse, tags=["Predictions"])
async def predict_price(
    symbol: str,
    days: int = Query(30, ge=1, le=90, description="Prediction horizon in days"),
):
    """Predict future price for a stock."""
    try:
        # Check cache first
        key = cache_key("prediction", symbol.upper(), days=days)
        cached = cache.get(key)
        if cached:
            logger.info(f"Cache HIT: predict/{symbol}")
            return PredictionResponse(**cached)
        
        logger.info(f"Cache MISS: predict/{symbol} - computing (this may take a while)...")
        df = data_fetcher.get_dataframe(symbol, period="2y")
        prediction = prediction_engine.predict(df, symbol, horizon_days=days, include_daily=False)
        
        result = PredictionResponse(
            symbol=prediction.symbol,
            current_price=prediction.current_price,
            predicted_price=prediction.predicted_price,
            predicted_change_pct=prediction.predicted_change_pct,
            predicted_direction=prediction.predicted_direction.value,
            confidence=prediction.confidence,
            price_lower_bound=prediction.price_lower_bound,
            price_upper_bound=prediction.price_upper_bound,
            model_agreement=prediction.model_agreement,
            volatility_forecast=prediction.volatility_forecast,
            disclaimer=prediction.disclaimer,
        )
        
        # Cache for longer since predictions are expensive
        cache.set(key, result.model_dump(), CACHE_TTL["prediction"])
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Risk endpoint
@app.get("/risk/{symbol}", response_model=RiskResponse, tags=["Risk"])
async def assess_risk(symbol: str):
    """Assess risk for a stock."""
    try:
        # Check cache first
        key = cache_key("risk", symbol.upper())
        cached = cache.get(key)
        if cached:
            logger.info(f"Cache HIT: risk/{symbol}")
            return RiskResponse(**cached)
        
        logger.info(f"Cache MISS: risk/{symbol} - computing...")
        assessment = risk_assessor.assess(symbol)
        
        result = RiskResponse(
            symbol=assessment.symbol,
            overall_risk_level=assessment.overall_risk_level.value,
            overall_risk_score=assessment.overall_risk_score,
            volatility_30d=assessment.volatility_30d,
            beta=assessment.beta,
            max_drawdown_1y=assessment.max_drawdown_1y,
            sharpe_ratio=assessment.sharpe_ratio,
            var_95_daily=assessment.var_95_daily,
            suitable_for=assessment.suitable_for,
            warnings=assessment.warnings,
            recommendations=assessment.recommendations,
        )
        
        # Cache the result
        cache.set(key, result.model_dump(), CACHE_TTL["risk"])
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Scanner endpoint
@app.get("/scan", response_model=ScanResponse, tags=["Scanner"])
async def scan_market(
    scan_type: str = Query("momentum", description="Scan type: momentum, value, oversold, dividend"),
    max_results: int = Query(10, ge=1, le=50, description="Maximum results"),
    market: str = Query("IN", description="Market: IN (India - NSE/BSE). Only Indian market is supported."),
):
    """Scan Indian market (NSE/BSE) for opportunities."""
    try:
        from invest_ink.scanner.market import MarketScanner
        st = ScanType(scan_type)
        # Always use Indian market scanner
        scanner = MarketScanner()
        criteria = ScanCriteria(scan_type=st, max_results=max_results)
        summary = scanner.scan(criteria)
        
        return ScanResponse(
            scan_type=summary.scan_type.value,
            total_scanned=summary.total_scanned,
            matches_found=summary.matches_found,
            results=[
                ScanResultResponse(
                    symbol=r.symbol,
                    name=r.name,
                    price=r.price,
                    change_pct=r.change_pct,
                    overall_score=r.overall_score,
                    signal=r.signal,
                    reasons=r.reasons,
                )
                for r in summary.results
            ],
        )
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scan type. Valid types: {', '.join(t.value for t in ScanType)}",
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Portfolio optimization endpoint
@app.post("/optimize", tags=["Portfolio"])
async def optimize_portfolio(
    symbols: list[str],
    method: str = Query("max_sharpe", description="Optimization method"),
    min_weight: float = Query(0.0, ge=0.0, le=1.0),
    max_weight: float = Query(0.25, ge=0.0, le=1.0),
):
    """Optimize portfolio allocation."""
    try:
        constraints = OptimizationConstraints(
            min_weight=min_weight,
            max_weight=max_weight,
        )
        result = portfolio_optimizer.optimize(symbols, method=method, constraints=constraints)
        
        return {
            "original_allocation": result.original_allocation,
            "optimized_allocation": result.optimized_allocation,
            "expected_return": result.expected_return,
            "expected_volatility": result.expected_volatility,
            "expected_sharpe": result.expected_sharpe,
            "return_improvement": result.return_improvement,
            "risk_reduction": result.risk_reduction,
            "sharpe_improvement": result.sharpe_improvement,
            "trades_needed": result.trades_needed,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Starter portfolios endpoint
@app.get("/starter-portfolios", tags=["Portfolio"])
async def get_starter_portfolios():
    """Get starter portfolio templates."""
    portfolios = {}
    for risk_level in ["conservative", "moderate", "aggressive"]:
        starter = portfolio_manager.get_starter_portfolio(risk_level)
        portfolios[risk_level] = {
            "name": starter.name,
            "description": starter.description,
            "allocation": starter.allocation,
            "expected_return": starter.expected_return,
            "expected_volatility": starter.expected_volatility,
            "expected_sharpe": starter.expected_sharpe,
            "min_investment": starter.min_investment,
            "rationale": starter.rationale,
        }
    return portfolios


# Run with uvicorn
def run_server():
    """Run the API server."""
    import uvicorn
    from invest_ink.config import settings
    
    uvicorn.run(
        "invest_ink.api.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.debug,
    )


if __name__ == "__main__":
    run_server()

