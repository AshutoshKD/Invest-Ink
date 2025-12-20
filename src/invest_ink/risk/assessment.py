"""
Risk Assessment Module.

Provides comprehensive risk analysis for:
- Individual stocks
- Portfolio positions
- Market conditions

Uses multiple risk metrics for accurate assessment.
"""

import logging
from dataclasses import dataclass, field
from datetime import datetime, date
from enum import Enum
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

from invest_ink.config import settings
from invest_ink.data.fetcher import data_fetcher

logger = logging.getLogger(__name__)


class RiskLevel(Enum):
    """Risk level classifications."""
    VERY_LOW = "very_low"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    VERY_HIGH = "very_high"


class RiskCategory(Enum):
    """Risk categories."""
    MARKET = "market"
    VOLATILITY = "volatility"
    LIQUIDITY = "liquidity"
    CONCENTRATION = "concentration"
    SECTOR = "sector"
    CURRENCY = "currency"


@dataclass
class RiskMetric:
    """Individual risk metric."""
    name: str
    value: float
    score: float  # 0-100 (higher = more risky)
    level: RiskLevel
    description: str
    benchmark: str | None = None


@dataclass
class RiskProfile:
    """User risk profile for personalized recommendations."""
    risk_tolerance: str  # "conservative", "moderate", "aggressive"
    investment_horizon: str  # "short", "medium", "long"
    max_drawdown_tolerance: float  # Maximum acceptable drawdown
    max_position_size: float  # Maximum single position size
    preferred_sectors: list[str] = field(default_factory=list)
    excluded_sectors: list[str] = field(default_factory=list)


@dataclass
class RiskAssessment:
    """Comprehensive risk assessment."""
    symbol: str
    current_price: float
    assessment_date: date
    
    # Overall risk
    overall_risk_level: RiskLevel
    overall_risk_score: float  # 0-100
    
    # Individual metrics
    metrics: list[RiskMetric]
    
    # Key risk indicators
    volatility_30d: float  # 30-day annualized volatility
    volatility_90d: float  # 90-day annualized volatility
    beta: float  # Market beta
    max_drawdown_1y: float  # Max drawdown in past year
    sharpe_ratio: float
    sortino_ratio: float
    
    # Value at Risk
    var_95_daily: float  # 95% VaR (daily)
    var_99_daily: float  # 99% VaR (daily)
    cvar_95_daily: float  # Conditional VaR (Expected Shortfall)
    
    # Liquidity risk
    avg_volume: float
    volume_volatility: float
    bid_ask_spread: float | None
    
    # Tail risk
    skewness: float
    kurtosis: float
    tail_risk_score: float
    
    # Warnings and recommendations
    warnings: list[str]
    recommendations: list[str]
    
    # Suitability for risk profiles
    suitable_for: list[str]  # Risk tolerance levels
    
    generated_at: datetime = field(default_factory=datetime.now)


class RiskAssessor:
    """
    Comprehensive risk assessment engine.
    
    Evaluates multiple dimensions of risk:
    - Price volatility
    - Downside risk (VaR, CVaR)
    - Liquidity risk
    - Tail risk (fat tails, skewness)
    - Market risk (beta, correlation)
    """

    # Risk score thresholds
    RISK_THRESHOLDS = {
        RiskLevel.VERY_LOW: (0, 20),
        RiskLevel.LOW: (20, 40),
        RiskLevel.MODERATE: (40, 60),
        RiskLevel.HIGH: (60, 80),
        RiskLevel.VERY_HIGH: (80, 100),
    }

    def __init__(self):
        self.data_fetcher = data_fetcher

    def assess(self, symbol: str) -> RiskAssessment:
        """
        Perform comprehensive risk assessment for a symbol.
        
        Args:
            symbol: Stock ticker symbol
            
        Returns:
            RiskAssessment with all risk metrics
        """
        symbol = symbol.upper()
        logger.info(f"Assessing risk for {symbol}")
        
        # Get historical data
        df = self.data_fetcher.get_dataframe(symbol, period="2y")
        
        if len(df) < 60:
            raise ValueError(f"Insufficient data for risk assessment: {len(df)} days")
        
        # Calculate returns
        returns = df["close"].pct_change().dropna()
        
        # Get current price
        current_price = df["close"].iloc[-1]
        
        # Calculate all metrics
        metrics = []
        
        # Volatility metrics
        vol_30d = self._calculate_volatility(returns, 30)
        vol_90d = self._calculate_volatility(returns, 90)
        
        metrics.append(self._create_volatility_metric(vol_30d, "30-day"))
        metrics.append(self._create_volatility_metric(vol_90d, "90-day"))
        
        # Beta (vs S&P 500)
        beta = self._calculate_beta(returns)
        metrics.append(self._create_beta_metric(beta))
        
        # Maximum drawdown
        max_dd = self._calculate_max_drawdown(df["close"])
        metrics.append(self._create_drawdown_metric(max_dd))
        
        # VaR and CVaR
        var_95 = self._calculate_var(returns, 0.95)
        var_99 = self._calculate_var(returns, 0.99)
        cvar_95 = self._calculate_cvar(returns, 0.95)
        
        metrics.append(self._create_var_metric(var_95, 95))
        metrics.append(self._create_var_metric(var_99, 99))
        
        # Sharpe and Sortino ratios
        sharpe = self._calculate_sharpe(returns)
        sortino = self._calculate_sortino(returns)
        
        metrics.append(self._create_sharpe_metric(sharpe))
        metrics.append(self._create_sortino_metric(sortino))
        
        # Liquidity metrics
        avg_volume = df["volume"].mean()
        volume_vol = df["volume"].std() / avg_volume if avg_volume > 0 else 0
        
        metrics.append(self._create_liquidity_metric(avg_volume, volume_vol))
        
        # Tail risk
        skewness = stats.skew(returns)
        kurtosis = stats.kurtosis(returns)
        tail_risk = self._calculate_tail_risk(skewness, kurtosis)
        
        metrics.append(self._create_tail_metric(skewness, kurtosis, tail_risk))
        
        # Calculate overall risk score
        overall_score = self._calculate_overall_score(metrics)
        overall_level = self._score_to_level(overall_score)
        
        # Generate warnings and recommendations
        warnings = self._generate_warnings(metrics, vol_30d, max_dd, beta)
        recommendations = self._generate_recommendations(overall_level, metrics)
        
        # Determine suitability
        suitable_for = self._determine_suitability(overall_level, vol_30d, max_dd)
        
        return RiskAssessment(
            symbol=symbol,
            current_price=current_price,
            assessment_date=date.today(),
            overall_risk_level=overall_level,
            overall_risk_score=round(overall_score, 1),
            metrics=metrics,
            volatility_30d=round(vol_30d * 100, 1),
            volatility_90d=round(vol_90d * 100, 1),
            beta=round(beta, 2),
            max_drawdown_1y=round(max_dd * 100, 1),
            sharpe_ratio=round(sharpe, 2),
            sortino_ratio=round(sortino, 2),
            var_95_daily=round(var_95 * 100, 2),
            var_99_daily=round(var_99 * 100, 2),
            cvar_95_daily=round(cvar_95 * 100, 2),
            avg_volume=avg_volume,
            volume_volatility=round(volume_vol, 2),
            bid_ask_spread=None,  # Would need Level 2 data
            skewness=round(skewness, 2),
            kurtosis=round(kurtosis, 2),
            tail_risk_score=round(tail_risk, 1),
            warnings=warnings,
            recommendations=recommendations,
            suitable_for=suitable_for,
        )

    def _calculate_volatility(self, returns: pd.Series, window: int) -> float:
        """Calculate annualized volatility."""
        if len(returns) < window:
            window = len(returns)
        recent_returns = returns.tail(window)
        return recent_returns.std() * np.sqrt(252)

    def _calculate_beta(self, returns: pd.Series) -> float:
        """Calculate beta against S&P 500."""
        try:
            spy_df = self.data_fetcher.get_dataframe("SPY", period="2y")
            spy_returns = spy_df["close"].pct_change().dropna()
            
            # Align dates
            common_idx = returns.index.intersection(spy_returns.index)
            if len(common_idx) < 60:
                return 1.0
            
            stock_ret = returns.loc[common_idx]
            market_ret = spy_returns.loc[common_idx]
            
            covariance = np.cov(stock_ret, market_ret)[0, 1]
            market_variance = np.var(market_ret)
            
            return covariance / market_variance if market_variance > 0 else 1.0
        except Exception:
            return 1.0

    def _calculate_max_drawdown(self, prices: pd.Series) -> float:
        """Calculate maximum drawdown."""
        cummax = prices.cummax()
        drawdown = (prices - cummax) / cummax
        return abs(drawdown.min())

    def _calculate_var(self, returns: pd.Series, confidence: float) -> float:
        """Calculate Value at Risk."""
        return abs(np.percentile(returns, (1 - confidence) * 100))

    def _calculate_cvar(self, returns: pd.Series, confidence: float) -> float:
        """Calculate Conditional VaR (Expected Shortfall)."""
        var = self._calculate_var(returns, confidence)
        return abs(returns[returns <= -var].mean()) if len(returns[returns <= -var]) > 0 else var

    def _calculate_sharpe(self, returns: pd.Series) -> float:
        """Calculate Sharpe ratio."""
        mean_return = returns.mean() * 252
        std_return = returns.std() * np.sqrt(252)
        return (mean_return - settings.default_risk_free_rate) / std_return if std_return > 0 else 0

    def _calculate_sortino(self, returns: pd.Series) -> float:
        """Calculate Sortino ratio."""
        mean_return = returns.mean() * 252
        downside_returns = returns[returns < 0]
        downside_std = downside_returns.std() * np.sqrt(252) if len(downside_returns) > 0 else returns.std() * np.sqrt(252)
        return (mean_return - settings.default_risk_free_rate) / downside_std if downside_std > 0 else 0

    def _calculate_tail_risk(self, skewness: float, kurtosis: float) -> float:
        """Calculate tail risk score based on distribution shape."""
        # Negative skew = more left tail risk
        # High kurtosis = fat tails
        skew_score = max(0, -skewness * 20)  # 0-40 points
        kurt_score = max(0, (kurtosis - 3) * 10)  # 0-40 points (excess kurtosis)
        return min(100, skew_score + kurt_score)

    def _create_volatility_metric(self, vol: float, period: str) -> RiskMetric:
        """Create volatility risk metric."""
        score = min(100, vol * 300)  # ~33% vol = 100 score
        level = self._score_to_level(score)
        
        return RiskMetric(
            name=f"Volatility ({period})",
            value=round(vol * 100, 1),
            score=round(score, 1),
            level=level,
            description=f"{period} annualized volatility: {vol*100:.1f}%",
            benchmark="S&P 500 avg: ~15-20%",
        )

    def _create_beta_metric(self, beta: float) -> RiskMetric:
        """Create beta risk metric."""
        # Beta > 1 = more volatile than market
        score = min(100, max(0, (abs(beta - 1) + max(0, beta - 1)) * 50))
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Market Beta",
            value=round(beta, 2),
            score=round(score, 1),
            level=level,
            description=f"Beta of {beta:.2f} vs S&P 500",
            benchmark="1.0 = market average",
        )

    def _create_drawdown_metric(self, max_dd: float) -> RiskMetric:
        """Create max drawdown risk metric."""
        score = min(100, max_dd * 200)  # 50% DD = 100 score
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Max Drawdown (1Y)",
            value=round(max_dd * 100, 1),
            score=round(score, 1),
            level=level,
            description=f"Maximum peak-to-trough decline: {max_dd*100:.1f}%",
            benchmark="S&P 500 avg: ~10-15% annually",
        )

    def _create_var_metric(self, var: float, confidence: int) -> RiskMetric:
        """Create VaR risk metric."""
        score = min(100, var * 2000)  # 5% daily VaR = 100 score
        level = self._score_to_level(score)
        
        return RiskMetric(
            name=f"Value at Risk ({confidence}%)",
            value=round(var * 100, 2),
            score=round(score, 1),
            level=level,
            description=f"{confidence}% confidence daily loss limit: {var*100:.2f}%",
            benchmark="Typical stock: 1-3%",
        )

    def _create_sharpe_metric(self, sharpe: float) -> RiskMetric:
        """Create Sharpe ratio metric (inverse risk)."""
        # Higher Sharpe = lower risk
        score = max(0, 100 - sharpe * 30)
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Sharpe Ratio",
            value=round(sharpe, 2),
            score=round(score, 1),
            level=level,
            description=f"Risk-adjusted return: {sharpe:.2f}",
            benchmark="> 1.0 is good, > 2.0 is excellent",
        )

    def _create_sortino_metric(self, sortino: float) -> RiskMetric:
        """Create Sortino ratio metric."""
        score = max(0, 100 - sortino * 25)
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Sortino Ratio",
            value=round(sortino, 2),
            score=round(score, 1),
            level=level,
            description=f"Downside risk-adjusted return: {sortino:.2f}",
            benchmark="> 2.0 is good",
        )

    def _create_liquidity_metric(self, avg_vol: float, vol_volatility: float) -> RiskMetric:
        """Create liquidity risk metric."""
        # Lower volume = higher risk
        if avg_vol > 10_000_000:
            score = 10
        elif avg_vol > 1_000_000:
            score = 30
        elif avg_vol > 100_000:
            score = 50
        elif avg_vol > 10_000:
            score = 70
        else:
            score = 90
        
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Liquidity",
            value=avg_vol,
            score=round(score, 1),
            level=level,
            description=f"Avg daily volume: {avg_vol:,.0f}",
            benchmark="> 1M shares is liquid",
        )

    def _create_tail_metric(self, skew: float, kurt: float, score: float) -> RiskMetric:
        """Create tail risk metric."""
        level = self._score_to_level(score)
        
        return RiskMetric(
            name="Tail Risk",
            value=round(score, 1),
            score=round(score, 1),
            level=level,
            description=f"Skewness: {skew:.2f}, Kurtosis: {kurt:.2f}",
            benchmark="Skew ~0, Kurtosis ~3 for normal",
        )

    def _calculate_overall_score(self, metrics: list[RiskMetric]) -> float:
        """Calculate weighted overall risk score."""
        weights = {
            "Volatility (30-day)": 0.20,
            "Volatility (90-day)": 0.10,
            "Market Beta": 0.15,
            "Max Drawdown (1Y)": 0.20,
            "Value at Risk (95%)": 0.10,
            "Value at Risk (99%)": 0.05,
            "Sharpe Ratio": 0.10,
            "Liquidity": 0.05,
            "Tail Risk": 0.05,
        }
        
        total_weight = 0
        weighted_score = 0
        
        for metric in metrics:
            weight = weights.get(metric.name, 0.05)
            weighted_score += metric.score * weight
            total_weight += weight
        
        return weighted_score / total_weight if total_weight > 0 else 50

    def _score_to_level(self, score: float) -> RiskLevel:
        """Convert risk score to risk level."""
        for level, (low, high) in self.RISK_THRESHOLDS.items():
            if low <= score < high:
                return level
        return RiskLevel.VERY_HIGH

    def _generate_warnings(
        self, metrics: list[RiskMetric], vol: float, max_dd: float, beta: float
    ) -> list[str]:
        """Generate risk warnings."""
        warnings = []
        
        if vol > 0.40:
            warnings.append("⚠️ Very high volatility - expect significant price swings")
        elif vol > 0.30:
            warnings.append("⚠️ High volatility - elevated price risk")
        
        if max_dd > 0.30:
            warnings.append("⚠️ Large historical drawdowns - substantial loss potential")
        
        if beta > 1.5:
            warnings.append("⚠️ High beta - amplified market movements")
        elif beta < 0:
            warnings.append("ℹ️ Negative beta - moves opposite to market")
        
        for metric in metrics:
            if metric.level == RiskLevel.VERY_HIGH:
                warnings.append(f"🔴 {metric.name}: {metric.description}")
        
        return warnings[:5]

    def _generate_recommendations(
        self, level: RiskLevel, metrics: list[RiskMetric]
    ) -> list[str]:
        """Generate risk management recommendations."""
        recs = []
        
        if level in [RiskLevel.HIGH, RiskLevel.VERY_HIGH]:
            recs.append("Consider smaller position size to manage risk")
            recs.append("Use stop-loss orders to limit downside")
            recs.append("Monitor position more frequently")
        
        if level == RiskLevel.MODERATE:
            recs.append("Standard position sizing appropriate")
            recs.append("Regular monitoring recommended")
        
        if level in [RiskLevel.LOW, RiskLevel.VERY_LOW]:
            recs.append("Suitable for larger position sizes")
            recs.append("Lower monitoring frequency acceptable")
        
        # Specific recommendations based on metrics
        for metric in metrics:
            if metric.name == "Liquidity" and metric.level in [RiskLevel.HIGH, RiskLevel.VERY_HIGH]:
                recs.append("Use limit orders due to low liquidity")
        
        return recs[:4]

    def _determine_suitability(
        self, level: RiskLevel, vol: float, max_dd: float
    ) -> list[str]:
        """Determine which risk profiles this asset is suitable for."""
        suitable = []
        
        if level in [RiskLevel.VERY_LOW, RiskLevel.LOW]:
            suitable.extend(["conservative", "moderate", "aggressive"])
        elif level == RiskLevel.MODERATE:
            suitable.extend(["moderate", "aggressive"])
        elif level == RiskLevel.HIGH:
            suitable.append("aggressive")
        # VERY_HIGH not suitable for any standard profile
        
        return suitable

    def get_quick_risk_score(self, symbol: str) -> dict[str, Any]:
        """Get quick risk assessment."""
        try:
            assessment = self.assess(symbol)
            return {
                "symbol": symbol,
                "risk_level": assessment.overall_risk_level.value,
                "risk_score": assessment.overall_risk_score,
                "volatility": assessment.volatility_30d,
                "beta": assessment.beta,
                "max_drawdown": assessment.max_drawdown_1y,
            }
        except Exception as e:
            logger.error(f"Quick risk assessment failed: {e}")
            return {
                "symbol": symbol,
                "risk_level": "unknown",
                "error": str(e),
            }


# Global instance
risk_assessor = RiskAssessor()

