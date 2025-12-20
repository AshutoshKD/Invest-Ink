"""
Market Scanner.

Scans the Indian market (NSE/BSE) for investment opportunities based on:
- Technical setups
- Fundamental value
- Momentum
- Risk-adjusted metrics
"""

import logging
import time
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any

from invest_ink.data.fetcher import data_fetcher
from invest_ink.analysis.technical import technical_analyzer
from invest_ink.analysis.fundamental import fundamental_analyzer
from invest_ink.risk.assessment import risk_assessor

logger = logging.getLogger(__name__)


class ScanType(Enum):
    """Type of market scan."""
    MOMENTUM = "momentum"
    VALUE = "value"
    QUALITY = "quality"
    GROWTH = "growth"
    OVERSOLD = "oversold"
    OVERBOUGHT = "overbought"
    BREAKOUT = "breakout"
    DIVIDEND = "dividend"


@dataclass
class ScanCriteria:
    """Criteria for market scan."""
    scan_type: ScanType
    min_price: float = 10.0  # ₹10 minimum for Indian stocks
    max_price: float = 50000.0  # ₹50,000 max
    min_volume: int = 50000  # Lower volume threshold for Indian market
    min_market_cap: float | None = None
    max_market_cap: float | None = None
    sectors: list[str] | None = None
    exclude_sectors: list[str] | None = None
    max_results: int = 20


@dataclass
class ScanResult:
    """Result of a market scan."""
    symbol: str
    name: str | None
    price: float
    change_pct: float
    volume: int
    market_cap: float | None
    sector: str | None
    
    # Scores
    technical_score: float
    fundamental_score: float
    risk_score: float
    overall_score: float
    
    # Key metrics
    metrics: dict[str, Any]
    
    # Reason for inclusion
    reasons: list[str]
    
    # Signal
    signal: str


@dataclass
class ScanSummary:
    """Summary of market scan."""
    scan_type: ScanType
    total_scanned: int
    matches_found: int
    results: list[ScanResult]
    market_conditions: dict[str, Any]
    generated_at: datetime = field(default_factory=datetime.now)


class MarketScanner:
    """
    Scans Indian market (NSE/BSE) for investment opportunities.
    
    Supports various scan types:
    - Momentum: Stocks with strong price momentum
    - Value: Undervalued stocks based on fundamentals
    - Quality: High-quality businesses
    - Growth: High growth stocks
    - Oversold: Technically oversold stocks
    - Overbought: Technically overbought (for potential exits)
    - Breakout: Stocks breaking key levels
    - Dividend: High dividend yield stocks
    """

    # Indian Market Universe - Nifty 50 + Popular stocks
    # Note: .NS suffix for NSE, .BO for BSE
    DEFAULT_UNIVERSE = [
        # Nifty 50 - Top 30 by market cap (NSE)
        "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS",
        "HINDUNILVR.NS", "SBIN.NS", "BHARTIARTL.NS", "ITC.NS", "KOTAKBANK.NS",
        "LT.NS", "HCLTECH.NS", "AXISBANK.NS", "ASIANPAINT.NS", "MARUTI.NS",
        "SUNPHARMA.NS", "TITAN.NS", "ULTRACEMCO.NS", "BAJFINANCE.NS", "WIPRO.NS",
        "NESTLEIND.NS", "ONGC.NS", "NTPC.NS", "POWERGRID.NS", "M&M.NS",
        "TATAMOTORS.NS", "ADANIENT.NS", "ADANIPORTS.NS", "TATASTEEL.NS", "JSWSTEEL.NS",
        # Popular mid-caps
        "ZOMATO.NS", "PAYTM.NS", "NYKAA.NS", "DMART.NS", "IRCTC.NS",
        "BAJAJ-AUTO.NS", "DRREDDY.NS", "CIPLA.NS", "DIVISLAB.NS", "EICHERMOT.NS",
        "GRASIM.NS", "INDUSINDBK.NS", "HEROMOTOCO.NS", "TECHM.NS", "APOLLOHOSP.NS",
        # Indian ETFs
        "NIFTYBEES.NS", "BANKBEES.NS",
    ]

    # Request delay to avoid rate limiting (seconds)
    REQUEST_DELAY = 0.5

    def __init__(self, universe: list[str] | None = None):
        """
        Initialize scanner for Indian market.
        
        Args:
            universe: Custom list of symbols to scan (defaults to Nifty 50+)
        """
        self.universe = universe or self.DEFAULT_UNIVERSE
        self.data_fetcher = data_fetcher
        self.technical = technical_analyzer
        self.fundamental = fundamental_analyzer
        self.risk = risk_assessor

    def scan(self, criteria: ScanCriteria) -> ScanSummary:
        """
        Scan Indian market based on criteria.
        
        Args:
            criteria: Scan criteria including type and filters
            
        Returns:
            ScanSummary with matching stocks
        """
        logger.info(f"Starting {criteria.scan_type.value} scan on Indian market")
        
        # Get market conditions first
        market_conditions = self._get_market_conditions()
        
        # Scan stocks sequentially to avoid rate limits
        results = []
        scanned = 0
        errors = 0
        max_errors = 5  # Stop if too many consecutive errors
        
        for symbol in self.universe:
            if errors >= max_errors:
                logger.warning(f"Too many errors ({errors}), stopping scan early")
                break
                
            scanned += 1
            try:
                result = self._evaluate_stock(symbol, criteria)
                if result:
                    results.append(result)
                errors = 0  # Reset on success
            except Exception as e:
                errors += 1
                logger.debug(f"Failed to evaluate {symbol}: {e}")
            
            # Small delay between requests to avoid rate limiting
            if scanned < len(self.universe):
                time.sleep(self.REQUEST_DELAY)
        
        # Sort by overall score
        results.sort(key=lambda x: x.overall_score, reverse=True)
        
        # Limit results
        results = results[:criteria.max_results]
        
        return ScanSummary(
            scan_type=criteria.scan_type,
            total_scanned=scanned,
            matches_found=len(results),
            results=results,
            market_conditions=market_conditions,
        )

    def _evaluate_stock(
        self, symbol: str, criteria: ScanCriteria
    ) -> ScanResult | None:
        """Evaluate a single stock against criteria."""
        try:
            # Get quote
            quote = self.data_fetcher.get_quote(symbol)
            
            # Apply basic filters
            if quote.price < criteria.min_price or quote.price > criteria.max_price:
                return None
            
            if quote.volume < criteria.min_volume:
                return None
            
            if criteria.min_market_cap and quote.market_cap:
                if quote.market_cap < criteria.min_market_cap:
                    return None
            
            if criteria.max_market_cap and quote.market_cap:
                if quote.market_cap > criteria.max_market_cap:
                    return None
            
            # Get fundamentals for sector filter
            try:
                fundamentals = self.data_fetcher.get_fundamentals(symbol)
                sector = fundamentals.sector
            except Exception:
                sector = None
            
            if criteria.sectors and sector not in criteria.sectors:
                return None
            
            if criteria.exclude_sectors and sector in criteria.exclude_sectors:
                return None
            
            # Get historical data
            df = self.data_fetcher.get_dataframe(symbol, period="6mo")
            
            if len(df) < 50:
                return None
            
            # Run analysis based on scan type
            tech_score, fund_score, risk_score, metrics, reasons = self._analyze_for_scan(
                symbol, df, criteria.scan_type
            )
            
            # Check if meets criteria for scan type
            if not self._meets_scan_criteria(criteria.scan_type, tech_score, fund_score, metrics):
                return None
            
            # Calculate overall score
            overall_score = self._calculate_scan_score(
                criteria.scan_type, tech_score, fund_score, risk_score
            )
            
            # Determine signal
            signal = self._determine_signal(overall_score, criteria.scan_type)
            
            return ScanResult(
                symbol=symbol,
                name=quote.name,
                price=quote.price,
                change_pct=quote.change_percent,
                volume=quote.volume,
                market_cap=quote.market_cap,
                sector=sector,
                technical_score=round(tech_score, 1),
                fundamental_score=round(fund_score, 1),
                risk_score=round(risk_score, 1),
                overall_score=round(overall_score, 1),
                metrics=metrics,
                reasons=reasons,
                signal=signal,
            )
            
        except Exception as e:
            logger.debug(f"Error evaluating {symbol}: {e}")
            return None

    def _analyze_for_scan(
        self, symbol: str, df, scan_type: ScanType
    ) -> tuple[float, float, float, dict, list[str]]:
        """Run analysis appropriate for scan type."""
        tech_score = 0
        fund_score = 0
        risk_score = 50
        metrics = {}
        reasons = []
        
        # Technical analysis
        try:
            tech_analysis = self.technical.analyze(df)
            tech_score = tech_analysis.overall_score
            metrics["rsi"] = round(df["close"].pct_change().rolling(14).apply(
                lambda x: 100 - 100 / (1 + (x[x > 0].sum() / abs(x[x < 0].sum())) if x[x < 0].sum() != 0 else 100)
            ).iloc[-1], 1) if len(df) > 14 else 50
            metrics["trend"] = tech_analysis.trend.value
        except Exception:
            metrics["rsi"] = 50
            metrics["trend"] = "unknown"
        
        # Fundamental analysis
        try:
            fundamentals = self.data_fetcher.get_fundamentals(symbol)
            fund_analysis = self.fundamental.analyze(fundamentals)
            fund_score = fund_analysis.overall_score
            metrics["pe_ratio"] = fundamentals.pe_ratio
            metrics["dividend_yield"] = fundamentals.dividend_yield
        except Exception:
            pass
        
        # Risk assessment
        try:
            risk_assessment = self.risk.assess(symbol)
            risk_score = risk_assessment.overall_risk_score
            metrics["volatility"] = risk_assessment.volatility_30d
        except Exception:
            metrics["volatility"] = None
        
        # Generate reasons based on scan type
        if scan_type == ScanType.MOMENTUM:
            if tech_score > 30:
                reasons.append("Strong technical momentum")
            if metrics.get("trend") in ["uptrend", "strong_uptrend"]:
                reasons.append("Confirmed uptrend")
        
        elif scan_type == ScanType.VALUE:
            if fund_score > 30:
                reasons.append("Attractive valuation")
            if metrics.get("pe_ratio") and metrics["pe_ratio"] < 15:
                reasons.append(f"Low P/E ratio ({metrics['pe_ratio']:.1f})")
        
        elif scan_type == ScanType.OVERSOLD:
            if metrics.get("rsi", 50) < 30:
                reasons.append(f"RSI oversold ({metrics['rsi']:.1f})")
            if tech_score < -20:
                reasons.append("Technical indicators bearish - potential bounce")
        
        elif scan_type == ScanType.OVERBOUGHT:
            if metrics.get("rsi", 50) > 70:
                reasons.append(f"RSI overbought ({metrics['rsi']:.1f})")
        
        elif scan_type == ScanType.DIVIDEND:
            div_yield = metrics.get("dividend_yield")
            if div_yield and div_yield > 0.03:
                reasons.append(f"High dividend yield ({div_yield*100:.1f}%)")
        
        return tech_score, fund_score, risk_score, metrics, reasons

    def _meets_scan_criteria(
        self, scan_type: ScanType, tech_score: float, fund_score: float, metrics: dict
    ) -> bool:
        """Check if stock meets criteria for scan type."""
        if scan_type == ScanType.MOMENTUM:
            return tech_score > 20 and metrics.get("trend") in ["uptrend", "strong_uptrend"]
        
        elif scan_type == ScanType.VALUE:
            return fund_score > 20
        
        elif scan_type == ScanType.QUALITY:
            return fund_score > 30
        
        elif scan_type == ScanType.GROWTH:
            return fund_score > 0  # Would need growth metrics
        
        elif scan_type == ScanType.OVERSOLD:
            return metrics.get("rsi", 50) < 35
        
        elif scan_type == ScanType.OVERBOUGHT:
            return metrics.get("rsi", 50) > 65
        
        elif scan_type == ScanType.BREAKOUT:
            return tech_score > 40
        
        elif scan_type == ScanType.DIVIDEND:
            div_yield = metrics.get("dividend_yield")
            return div_yield is not None and div_yield > 0.02
        
        return True

    def _calculate_scan_score(
        self, scan_type: ScanType, tech: float, fund: float, risk: float
    ) -> float:
        """Calculate overall score based on scan type weighting."""
        # Different weightings for different scan types
        if scan_type == ScanType.MOMENTUM:
            return tech * 0.7 + fund * 0.1 + (100 - risk) * 0.2
        
        elif scan_type == ScanType.VALUE:
            return tech * 0.2 + fund * 0.6 + (100 - risk) * 0.2
        
        elif scan_type == ScanType.QUALITY:
            return tech * 0.2 + fund * 0.5 + (100 - risk) * 0.3
        
        elif scan_type == ScanType.OVERSOLD:
            return -tech * 0.6 + fund * 0.2 + (100 - risk) * 0.2  # Negative tech = more oversold
        
        elif scan_type == ScanType.OVERBOUGHT:
            return tech * 0.7 + fund * 0.1 + (100 - risk) * 0.2
        
        else:
            return tech * 0.4 + fund * 0.4 + (100 - risk) * 0.2

    def _determine_signal(self, score: float, scan_type: ScanType) -> str:
        """Determine signal based on score and scan type."""
        if scan_type == ScanType.OVERBOUGHT:
            if score > 60:
                return "SELL"
            return "WATCH"
        
        if score > 60:
            return "STRONG BUY"
        elif score > 30:
            return "BUY"
        elif score > 0:
            return "WATCH"
        else:
            return "AVOID"

    def _get_market_conditions(self) -> dict[str, Any]:
        """Get current Indian market conditions."""
        try:
            # Use Nifty 50 index for market conditions
            nifty = self.data_fetcher.get_quote("^NSEI")
            
            return {
                "nifty50_price": nifty.price,
                "nifty50_change": nifty.change_percent,
                "market_sentiment": "bullish" if nifty.change_percent > 0 else "bearish",
                "market": "NSE/BSE",
            }
        except Exception:
            try:
                # Fallback to Nifty ETF
                nifty_bees = self.data_fetcher.get_quote("NIFTYBEES.NS")
                return {
                    "niftybees_price": nifty_bees.price,
                    "niftybees_change": nifty_bees.change_percent,
                    "market_sentiment": "bullish" if nifty_bees.change_percent > 0 else "bearish",
                    "market": "NSE/BSE",
                }
            except Exception:
                return {"market": "NSE/BSE", "error": "Could not fetch market conditions"}

    def quick_scan(self, scan_type: str = "momentum") -> list[dict[str, Any]]:
        """Run a quick scan and return simplified results."""
        try:
            criteria = ScanCriteria(
                scan_type=ScanType(scan_type),
                max_results=10,
            )
            summary = self.scan(criteria)
            
            return [
                {
                    "symbol": r.symbol,
                    "name": r.name,
                    "price": r.price,
                    "change_pct": r.change_pct,
                    "score": r.overall_score,
                    "signal": r.signal,
                    "reasons": r.reasons[:2],
                }
                for r in summary.results
            ]
        except Exception as e:
            logger.error(f"Quick scan failed: {e}")
            return []


# Global instance - India market only
market_scanner = MarketScanner()
