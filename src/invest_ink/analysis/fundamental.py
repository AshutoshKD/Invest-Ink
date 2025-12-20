"""
Fundamental Analysis Module.

Evaluates stocks based on financial health, valuation metrics,
and business quality indicators. Uses a multi-factor scoring system
for maximum accuracy.
"""

import logging
from dataclasses import dataclass
from enum import Enum
from typing import Any

from invest_ink.data.models import FundamentalData

logger = logging.getLogger(__name__)


class ValuationRating(Enum):
    """Valuation rating categories."""
    DEEP_VALUE = "deep_value"
    UNDERVALUED = "undervalued"
    FAIR_VALUE = "fair_value"
    OVERVALUED = "overvalued"
    EXTREMELY_OVERVALUED = "extremely_overvalued"


class QualityRating(Enum):
    """Business quality rating."""
    EXCELLENT = "excellent"
    GOOD = "good"
    AVERAGE = "average"
    POOR = "poor"
    VERY_POOR = "very_poor"


class FinancialHealthRating(Enum):
    """Financial health rating."""
    VERY_STRONG = "very_strong"
    STRONG = "strong"
    MODERATE = "moderate"
    WEAK = "weak"
    VERY_WEAK = "very_weak"


@dataclass
class FundamentalScore:
    """Individual fundamental metric score."""
    metric: str
    value: float | None
    score: float  # -100 to +100
    weight: float
    interpretation: str
    benchmark: str


@dataclass
class FundamentalSummary:
    """Comprehensive fundamental analysis summary."""
    symbol: str
    name: str | None
    sector: str | None
    industry: str | None
    
    # Ratings
    valuation_rating: ValuationRating
    quality_rating: QualityRating
    financial_health_rating: FinancialHealthRating
    
    # Scores
    valuation_score: float  # -100 to +100
    quality_score: float
    financial_health_score: float
    growth_score: float
    overall_score: float
    
    # Individual metrics
    metrics: list[FundamentalScore]
    
    # Summary
    strengths: list[str]
    weaknesses: list[str]
    fair_value_estimate: float | None
    upside_potential: float | None  # Percentage
    
    recommendation: str


class FundamentalAnalyzer:
    """
    Production-grade fundamental analysis engine.
    
    Uses a multi-factor model scoring:
    - Valuation (P/E, P/B, P/S, PEG)
    - Quality (ROE, ROA, Margins)
    - Financial Health (Debt ratios, Current ratio)
    - Growth (Revenue growth, Earnings growth)
    """

    # Sector-specific P/E benchmarks
    SECTOR_PE_BENCHMARKS = {
        "Technology": 35,
        "Healthcare": 25,
        "Financial Services": 15,
        "Consumer Cyclical": 20,
        "Consumer Defensive": 22,
        "Industrials": 20,
        "Basic Materials": 15,
        "Energy": 12,
        "Utilities": 18,
        "Real Estate": 35,
        "Communication Services": 25,
        "default": 20,
    }

    # Metric weights for overall score
    CATEGORY_WEIGHTS = {
        "valuation": 0.30,
        "quality": 0.25,
        "financial_health": 0.25,
        "growth": 0.20,
    }

    def analyze(self, fundamentals: FundamentalData) -> FundamentalSummary:
        """
        Perform comprehensive fundamental analysis.
        
        Args:
            fundamentals: FundamentalData from data fetcher
            
        Returns:
            FundamentalSummary with all scores and recommendations
        """
        metrics = []
        
        # Calculate valuation scores
        valuation_metrics = self._analyze_valuation(fundamentals)
        metrics.extend(valuation_metrics)
        valuation_score = self._calculate_category_score(valuation_metrics)
        valuation_rating = self._get_valuation_rating(valuation_score)
        
        # Calculate quality scores
        quality_metrics = self._analyze_quality(fundamentals)
        metrics.extend(quality_metrics)
        quality_score = self._calculate_category_score(quality_metrics)
        quality_rating = self._get_quality_rating(quality_score)
        
        # Calculate financial health scores
        health_metrics = self._analyze_financial_health(fundamentals)
        metrics.extend(health_metrics)
        health_score = self._calculate_category_score(health_metrics)
        health_rating = self._get_health_rating(health_score)
        
        # Calculate growth scores
        growth_metrics = self._analyze_growth(fundamentals)
        metrics.extend(growth_metrics)
        growth_score = self._calculate_category_score(growth_metrics)
        
        # Calculate overall score
        overall_score = (
            valuation_score * self.CATEGORY_WEIGHTS["valuation"] +
            quality_score * self.CATEGORY_WEIGHTS["quality"] +
            health_score * self.CATEGORY_WEIGHTS["financial_health"] +
            growth_score * self.CATEGORY_WEIGHTS["growth"]
        )
        
        # Identify strengths and weaknesses
        strengths, weaknesses = self._identify_strengths_weaknesses(metrics)
        
        # Estimate fair value
        fair_value, upside = self._estimate_fair_value(fundamentals, quality_score)
        
        # Generate recommendation
        recommendation = self._generate_recommendation(
            overall_score, valuation_rating, quality_rating, health_rating
        )
        
        return FundamentalSummary(
            symbol=fundamentals.symbol,
            name=fundamentals.name,
            sector=fundamentals.sector,
            industry=fundamentals.industry,
            valuation_rating=valuation_rating,
            quality_rating=quality_rating,
            financial_health_rating=health_rating,
            valuation_score=valuation_score,
            quality_score=quality_score,
            financial_health_score=health_score,
            growth_score=growth_score,
            overall_score=overall_score,
            metrics=metrics,
            strengths=strengths,
            weaknesses=weaknesses,
            fair_value_estimate=fair_value,
            upside_potential=upside,
            recommendation=recommendation,
        )

    def _analyze_valuation(self, f: FundamentalData) -> list[FundamentalScore]:
        """Analyze valuation metrics."""
        scores = []
        sector_pe = self.SECTOR_PE_BENCHMARKS.get(
            f.sector or "default", self.SECTOR_PE_BENCHMARKS["default"]
        )
        
        # P/E Ratio
        if f.pe_ratio is not None:
            if f.pe_ratio <= 0:
                score = -50  # Negative earnings
                interpretation = "Negative earnings - concerning"
            elif f.pe_ratio < sector_pe * 0.5:
                score = 80
                interpretation = f"Significantly undervalued vs sector ({sector_pe:.1f}x)"
            elif f.pe_ratio < sector_pe * 0.8:
                score = 50
                interpretation = f"Undervalued vs sector ({sector_pe:.1f}x)"
            elif f.pe_ratio < sector_pe * 1.2:
                score = 20
                interpretation = f"Fair value vs sector ({sector_pe:.1f}x)"
            elif f.pe_ratio < sector_pe * 1.5:
                score = -30
                interpretation = f"Overvalued vs sector ({sector_pe:.1f}x)"
            else:
                score = -60
                interpretation = f"Significantly overvalued vs sector ({sector_pe:.1f}x)"
            
            scores.append(FundamentalScore(
                metric="P/E Ratio",
                value=f.pe_ratio,
                score=score,
                weight=0.30,
                interpretation=interpretation,
                benchmark=f"Sector avg: {sector_pe:.1f}x",
            ))
        
        # Forward P/E
        if f.forward_pe is not None and f.forward_pe > 0:
            if f.forward_pe < 10:
                score = 70
                interpretation = "Very attractive forward valuation"
            elif f.forward_pe < 15:
                score = 50
                interpretation = "Attractive forward valuation"
            elif f.forward_pe < 25:
                score = 20
                interpretation = "Reasonable forward valuation"
            elif f.forward_pe < 35:
                score = -20
                interpretation = "Elevated forward valuation"
            else:
                score = -50
                interpretation = "Very high forward valuation"
            
            scores.append(FundamentalScore(
                metric="Forward P/E",
                value=f.forward_pe,
                score=score,
                weight=0.25,
                interpretation=interpretation,
                benchmark="Market avg: 18-22x",
            ))
        
        # PEG Ratio
        if f.peg_ratio is not None and f.peg_ratio > 0:
            if f.peg_ratio < 0.5:
                score = 80
                interpretation = "Exceptional value relative to growth"
            elif f.peg_ratio < 1:
                score = 60
                interpretation = "Good value relative to growth"
            elif f.peg_ratio < 1.5:
                score = 20
                interpretation = "Fair value relative to growth"
            elif f.peg_ratio < 2:
                score = -20
                interpretation = "Somewhat expensive relative to growth"
            else:
                score = -50
                interpretation = "Expensive relative to growth"
            
            scores.append(FundamentalScore(
                metric="PEG Ratio",
                value=f.peg_ratio,
                score=score,
                weight=0.20,
                interpretation=interpretation,
                benchmark="< 1.0 is attractive",
            ))
        
        # Price to Book
        if f.price_to_book is not None and f.price_to_book > 0:
            if f.price_to_book < 1:
                score = 70
                interpretation = "Trading below book value"
            elif f.price_to_book < 2:
                score = 40
                interpretation = "Reasonable P/B ratio"
            elif f.price_to_book < 4:
                score = 0
                interpretation = "Moderate P/B ratio"
            elif f.price_to_book < 8:
                score = -30
                interpretation = "Elevated P/B ratio"
            else:
                score = -60
                interpretation = "Very high P/B ratio"
            
            scores.append(FundamentalScore(
                metric="Price to Book",
                value=f.price_to_book,
                score=score,
                weight=0.15,
                interpretation=interpretation,
                benchmark="< 3.0 is reasonable",
            ))
        
        # Price to Sales
        if f.price_to_sales is not None and f.price_to_sales > 0:
            if f.price_to_sales < 1:
                score = 60
                interpretation = "Very attractive P/S ratio"
            elif f.price_to_sales < 3:
                score = 30
                interpretation = "Reasonable P/S ratio"
            elif f.price_to_sales < 6:
                score = 0
                interpretation = "Moderate P/S ratio"
            elif f.price_to_sales < 10:
                score = -30
                interpretation = "Elevated P/S ratio"
            else:
                score = -60
                interpretation = "Very high P/S ratio"
            
            scores.append(FundamentalScore(
                metric="Price to Sales",
                value=f.price_to_sales,
                score=score,
                weight=0.10,
                interpretation=interpretation,
                benchmark="< 3.0 is reasonable",
            ))
        
        return scores

    def _analyze_quality(self, f: FundamentalData) -> list[FundamentalScore]:
        """Analyze business quality metrics."""
        scores = []
        
        # Return on Equity
        if f.return_on_equity is not None:
            roe = f.return_on_equity * 100 if f.return_on_equity < 1 else f.return_on_equity
            if roe > 25:
                score = 80
                interpretation = "Excellent return on equity"
            elif roe > 15:
                score = 50
                interpretation = "Good return on equity"
            elif roe > 10:
                score = 20
                interpretation = "Adequate return on equity"
            elif roe > 0:
                score = -20
                interpretation = "Below average return on equity"
            else:
                score = -60
                interpretation = "Negative return on equity"
            
            scores.append(FundamentalScore(
                metric="Return on Equity",
                value=roe,
                score=score,
                weight=0.30,
                interpretation=interpretation,
                benchmark="> 15% is good",
            ))
        
        # Return on Assets
        if f.return_on_assets is not None:
            roa = f.return_on_assets * 100 if f.return_on_assets < 1 else f.return_on_assets
            if roa > 15:
                score = 80
                interpretation = "Excellent asset efficiency"
            elif roa > 8:
                score = 50
                interpretation = "Good asset efficiency"
            elif roa > 4:
                score = 20
                interpretation = "Adequate asset efficiency"
            elif roa > 0:
                score = -20
                interpretation = "Low asset efficiency"
            else:
                score = -60
                interpretation = "Negative return on assets"
            
            scores.append(FundamentalScore(
                metric="Return on Assets",
                value=roa,
                score=score,
                weight=0.25,
                interpretation=interpretation,
                benchmark="> 8% is good",
            ))
        
        # Profit Margin
        if f.profit_margin is not None:
            margin = f.profit_margin * 100 if f.profit_margin < 1 else f.profit_margin
            if margin > 20:
                score = 80
                interpretation = "Excellent profit margins"
            elif margin > 10:
                score = 50
                interpretation = "Good profit margins"
            elif margin > 5:
                score = 20
                interpretation = "Adequate profit margins"
            elif margin > 0:
                score = -20
                interpretation = "Thin profit margins"
            else:
                score = -60
                interpretation = "Negative margins"
            
            scores.append(FundamentalScore(
                metric="Profit Margin",
                value=margin,
                score=score,
                weight=0.25,
                interpretation=interpretation,
                benchmark="> 10% is good",
            ))
        
        # Operating Margin
        if f.operating_margin is not None:
            op_margin = f.operating_margin * 100 if f.operating_margin < 1 else f.operating_margin
            if op_margin > 25:
                score = 80
                interpretation = "Excellent operating efficiency"
            elif op_margin > 15:
                score = 50
                interpretation = "Good operating efficiency"
            elif op_margin > 8:
                score = 20
                interpretation = "Adequate operating efficiency"
            elif op_margin > 0:
                score = -20
                interpretation = "Low operating efficiency"
            else:
                score = -60
                interpretation = "Negative operating margin"
            
            scores.append(FundamentalScore(
                metric="Operating Margin",
                value=op_margin,
                score=score,
                weight=0.20,
                interpretation=interpretation,
                benchmark="> 15% is good",
            ))
        
        return scores

    def _analyze_financial_health(self, f: FundamentalData) -> list[FundamentalScore]:
        """Analyze financial health metrics."""
        scores = []
        
        # Debt to Equity
        if f.debt_to_equity is not None:
            de = f.debt_to_equity
            if de < 0.3:
                score = 80
                interpretation = "Very low debt - strong balance sheet"
            elif de < 0.6:
                score = 50
                interpretation = "Conservative debt levels"
            elif de < 1.0:
                score = 20
                interpretation = "Moderate debt levels"
            elif de < 2.0:
                score = -30
                interpretation = "High debt levels"
            else:
                score = -60
                interpretation = "Very high debt - elevated risk"
            
            scores.append(FundamentalScore(
                metric="Debt to Equity",
                value=de,
                score=score,
                weight=0.35,
                interpretation=interpretation,
                benchmark="< 0.6 is conservative",
            ))
        
        # Current Ratio
        if f.current_ratio is not None:
            cr = f.current_ratio
            if cr > 2.5:
                score = 60
                interpretation = "Strong liquidity position"
            elif cr > 1.5:
                score = 50
                interpretation = "Good liquidity position"
            elif cr > 1.0:
                score = 20
                interpretation = "Adequate liquidity"
            elif cr > 0.7:
                score = -30
                interpretation = "Tight liquidity position"
            else:
                score = -60
                interpretation = "Liquidity concerns"
            
            scores.append(FundamentalScore(
                metric="Current Ratio",
                value=cr,
                score=score,
                weight=0.30,
                interpretation=interpretation,
                benchmark="> 1.5 is healthy",
            ))
        
        # Quick Ratio
        if f.quick_ratio is not None:
            qr = f.quick_ratio
            if qr > 2.0:
                score = 60
                interpretation = "Very strong quick ratio"
            elif qr > 1.0:
                score = 40
                interpretation = "Good quick ratio"
            elif qr > 0.7:
                score = 10
                interpretation = "Adequate quick ratio"
            else:
                score = -40
                interpretation = "Low quick ratio - potential liquidity issues"
            
            scores.append(FundamentalScore(
                metric="Quick Ratio",
                value=qr,
                score=score,
                weight=0.20,
                interpretation=interpretation,
                benchmark="> 1.0 is healthy",
            ))
        
        # Free Cash Flow (relative to market cap)
        if f.free_cash_flow is not None and f.market_cap is not None and f.market_cap > 0:
            fcf_yield = (f.free_cash_flow / f.market_cap) * 100
            if fcf_yield > 10:
                score = 80
                interpretation = f"Excellent FCF yield ({fcf_yield:.1f}%)"
            elif fcf_yield > 5:
                score = 50
                interpretation = f"Good FCF yield ({fcf_yield:.1f}%)"
            elif fcf_yield > 2:
                score = 20
                interpretation = f"Moderate FCF yield ({fcf_yield:.1f}%)"
            elif fcf_yield > 0:
                score = -10
                interpretation = f"Low FCF yield ({fcf_yield:.1f}%)"
            else:
                score = -50
                interpretation = "Negative free cash flow"
            
            scores.append(FundamentalScore(
                metric="FCF Yield",
                value=fcf_yield,
                score=score,
                weight=0.15,
                interpretation=interpretation,
                benchmark="> 5% is attractive",
            ))
        
        return scores

    def _analyze_growth(self, f: FundamentalData) -> list[FundamentalScore]:
        """Analyze growth metrics."""
        scores = []
        
        # Revenue Growth
        if f.revenue_growth is not None:
            growth = f.revenue_growth * 100 if abs(f.revenue_growth) < 5 else f.revenue_growth
            if growth > 30:
                score = 80
                interpretation = "Exceptional revenue growth"
            elif growth > 15:
                score = 50
                interpretation = "Strong revenue growth"
            elif growth > 5:
                score = 20
                interpretation = "Moderate revenue growth"
            elif growth > 0:
                score = -10
                interpretation = "Slow revenue growth"
            elif growth > -10:
                score = -40
                interpretation = "Revenue declining"
            else:
                score = -70
                interpretation = "Significant revenue decline"
            
            scores.append(FundamentalScore(
                metric="Revenue Growth",
                value=growth,
                score=score,
                weight=0.40,
                interpretation=interpretation,
                benchmark="> 10% is good",
            ))
        
        # Earnings Growth
        if f.earnings_growth is not None:
            growth = f.earnings_growth * 100 if abs(f.earnings_growth) < 5 else f.earnings_growth
            if growth > 40:
                score = 80
                interpretation = "Exceptional earnings growth"
            elif growth > 20:
                score = 50
                interpretation = "Strong earnings growth"
            elif growth > 5:
                score = 20
                interpretation = "Moderate earnings growth"
            elif growth > 0:
                score = 0
                interpretation = "Flat earnings"
            elif growth > -15:
                score = -40
                interpretation = "Earnings declining"
            else:
                score = -70
                interpretation = "Significant earnings decline"
            
            scores.append(FundamentalScore(
                metric="Earnings Growth",
                value=growth,
                score=score,
                weight=0.40,
                interpretation=interpretation,
                benchmark="> 15% is good",
            ))
        
        # Dividend Yield (for income)
        if f.dividend_yield is not None and f.dividend_yield > 0:
            div_yield = f.dividend_yield * 100 if f.dividend_yield < 1 else f.dividend_yield
            if div_yield > 5:
                score = 40
                interpretation = f"High dividend yield ({div_yield:.2f}%)"
            elif div_yield > 2:
                score = 30
                interpretation = f"Good dividend yield ({div_yield:.2f}%)"
            elif div_yield > 0.5:
                score = 10
                interpretation = f"Moderate dividend yield ({div_yield:.2f}%)"
            else:
                score = 0
                interpretation = f"Low dividend yield ({div_yield:.2f}%)"
            
            scores.append(FundamentalScore(
                metric="Dividend Yield",
                value=div_yield,
                score=score,
                weight=0.20,
                interpretation=interpretation,
                benchmark="2-5% is typical",
            ))
        
        return scores

    def _calculate_category_score(self, scores: list[FundamentalScore]) -> float:
        """Calculate weighted average score for a category."""
        if not scores:
            return 0
        
        total_weight = sum(s.weight for s in scores)
        if total_weight == 0:
            return 0
        
        weighted_sum = sum(s.score * s.weight for s in scores)
        return weighted_sum / total_weight

    def _get_valuation_rating(self, score: float) -> ValuationRating:
        """Convert valuation score to rating."""
        if score >= 50:
            return ValuationRating.DEEP_VALUE
        elif score >= 20:
            return ValuationRating.UNDERVALUED
        elif score >= -20:
            return ValuationRating.FAIR_VALUE
        elif score >= -50:
            return ValuationRating.OVERVALUED
        else:
            return ValuationRating.EXTREMELY_OVERVALUED

    def _get_quality_rating(self, score: float) -> QualityRating:
        """Convert quality score to rating."""
        if score >= 60:
            return QualityRating.EXCELLENT
        elif score >= 30:
            return QualityRating.GOOD
        elif score >= 0:
            return QualityRating.AVERAGE
        elif score >= -30:
            return QualityRating.POOR
        else:
            return QualityRating.VERY_POOR

    def _get_health_rating(self, score: float) -> FinancialHealthRating:
        """Convert health score to rating."""
        if score >= 50:
            return FinancialHealthRating.VERY_STRONG
        elif score >= 25:
            return FinancialHealthRating.STRONG
        elif score >= 0:
            return FinancialHealthRating.MODERATE
        elif score >= -25:
            return FinancialHealthRating.WEAK
        else:
            return FinancialHealthRating.VERY_WEAK

    def _identify_strengths_weaknesses(
        self, metrics: list[FundamentalScore]
    ) -> tuple[list[str], list[str]]:
        """Identify key strengths and weaknesses."""
        strengths = []
        weaknesses = []
        
        for metric in sorted(metrics, key=lambda x: x.score, reverse=True):
            if metric.score >= 50 and len(strengths) < 5:
                strengths.append(f"{metric.metric}: {metric.interpretation}")
            elif metric.score <= -30 and len(weaknesses) < 5:
                weaknesses.append(f"{metric.metric}: {metric.interpretation}")
        
        return strengths, weaknesses

    def _estimate_fair_value(
        self, f: FundamentalData, quality_score: float
    ) -> tuple[float | None, float | None]:
        """
        Estimate fair value using multiple methods.
        
        This is a simplified model - production systems would use DCF,
        comparable analysis, and other sophisticated methods.
        """
        if f.eps is None or f.eps <= 0:
            return None, None
        
        # Base P/E for fair value (adjusted for quality)
        base_pe = self.SECTOR_PE_BENCHMARKS.get(
            f.sector or "default", self.SECTOR_PE_BENCHMARKS["default"]
        )
        
        # Adjust for quality
        quality_adjustment = 1 + (quality_score / 200)  # -50% to +50%
        adjusted_pe = base_pe * quality_adjustment
        
        # Adjust for growth
        if f.earnings_growth is not None:
            growth = f.earnings_growth * 100 if abs(f.earnings_growth) < 5 else f.earnings_growth
            growth_adjustment = 1 + (growth / 100) * 0.5  # Growth premium
            adjusted_pe *= max(0.5, min(2.0, growth_adjustment))
        
        fair_value = f.eps * adjusted_pe
        
        # Calculate upside if we have current market cap and shares
        if f.market_cap and f.shares_outstanding:
            current_price = f.market_cap / f.shares_outstanding
            upside = ((fair_value - current_price) / current_price) * 100
            return round(fair_value, 2), round(upside, 1)
        
        return round(fair_value, 2), None

    def _generate_recommendation(
        self,
        overall_score: float,
        valuation: ValuationRating,
        quality: QualityRating,
        health: FinancialHealthRating,
    ) -> str:
        """Generate investment recommendation."""
        # Strong buy: Good valuation + quality + health
        if (valuation in [ValuationRating.DEEP_VALUE, ValuationRating.UNDERVALUED] and
            quality in [QualityRating.EXCELLENT, QualityRating.GOOD] and
            health in [FinancialHealthRating.VERY_STRONG, FinancialHealthRating.STRONG]):
            return "STRONG BUY"
        
        # Buy: Good overall score
        if overall_score >= 30:
            return "BUY"
        
        # Strong sell: Bad valuation + weak fundamentals
        if (valuation in [ValuationRating.EXTREMELY_OVERVALUED] and
            (quality in [QualityRating.POOR, QualityRating.VERY_POOR] or
             health in [FinancialHealthRating.WEAK, FinancialHealthRating.VERY_WEAK])):
            return "STRONG SELL"
        
        # Sell: Poor overall score
        if overall_score <= -30:
            return "SELL"
        
        return "HOLD"

    def get_quick_score(self, fundamentals: FundamentalData) -> dict[str, Any]:
        """Get a quick fundamental score."""
        try:
            analysis = self.analyze(fundamentals)
            return {
                "overall_score": analysis.overall_score,
                "valuation": analysis.valuation_rating.value,
                "quality": analysis.quality_rating.value,
                "financial_health": analysis.financial_health_rating.value,
                "recommendation": analysis.recommendation,
            }
        except Exception as e:
            logger.error(f"Error in quick fundamental score: {e}")
            return {
                "overall_score": 0,
                "valuation": "unknown",
                "quality": "unknown",
                "financial_health": "unknown",
                "recommendation": "HOLD",
            }


# Global instance
fundamental_analyzer = FundamentalAnalyzer()

