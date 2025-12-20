"""
Data models for stock information.

These Pydantic models ensure type safety and validation across the application.
"""

from datetime import datetime, date
from typing import Any

from pydantic import BaseModel, Field, field_validator


class StockData(BaseModel):
    """Real-time stock data."""

    symbol: str
    name: str | None = None
    price: float
    change: float = 0.0
    change_percent: float = 0.0
    volume: int = 0
    market_cap: float | None = None
    pe_ratio: float | None = None
    dividend_yield: float | None = None
    fifty_two_week_high: float | None = None
    fifty_two_week_low: float | None = None
    timestamp: datetime = Field(default_factory=datetime.now)

    @field_validator("symbol", mode="before")
    @classmethod
    def uppercase_symbol(cls, v: str) -> str:
        return v.upper().strip()


class HistoricalBar(BaseModel):
    """Single historical price bar."""

    date: date
    open: float
    high: float
    low: float
    close: float
    volume: int
    adjusted_close: float | None = None


class HistoricalData(BaseModel):
    """Historical price data for a stock."""

    symbol: str
    bars: list[HistoricalBar]
    start_date: date
    end_date: date
    interval: str = "1d"

    @property
    def closes(self) -> list[float]:
        """Get list of closing prices."""
        return [bar.close for bar in self.bars]

    @property
    def volumes(self) -> list[int]:
        """Get list of volumes."""
        return [bar.volume for bar in self.bars]

    @property
    def dates(self) -> list[date]:
        """Get list of dates."""
        return [bar.date for bar in self.bars]


class FundamentalData(BaseModel):
    """Fundamental financial data for a stock."""

    symbol: str
    name: str | None = None
    sector: str | None = None
    industry: str | None = None

    # Valuation
    market_cap: float | None = None
    enterprise_value: float | None = None
    pe_ratio: float | None = None
    forward_pe: float | None = None
    peg_ratio: float | None = None
    price_to_book: float | None = None
    price_to_sales: float | None = None

    # Profitability
    profit_margin: float | None = None
    operating_margin: float | None = None
    return_on_equity: float | None = None
    return_on_assets: float | None = None

    # Growth
    revenue_growth: float | None = None
    earnings_growth: float | None = None
    revenue: float | None = None
    gross_profit: float | None = None
    ebitda: float | None = None
    net_income: float | None = None
    eps: float | None = None

    # Dividends
    dividend_yield: float | None = None
    dividend_rate: float | None = None
    payout_ratio: float | None = None

    # Financial Health
    total_cash: float | None = None
    total_debt: float | None = None
    debt_to_equity: float | None = None
    current_ratio: float | None = None
    quick_ratio: float | None = None
    free_cash_flow: float | None = None

    # Other
    beta: float | None = None
    shares_outstanding: float | None = None
    float_shares: float | None = None
    short_ratio: float | None = None

    timestamp: datetime = Field(default_factory=datetime.now)


class NewsArticle(BaseModel):
    """News article data."""

    title: str
    source: str | None = None
    url: str | None = None
    published_at: datetime | None = None
    summary: str | None = None
    sentiment_score: float | None = None  # -1 to 1
    relevance_score: float | None = None  # 0 to 1
    symbols: list[str] = Field(default_factory=list)


class EarningsData(BaseModel):
    """Earnings data for a stock."""

    symbol: str
    report_date: date | None = None
    fiscal_quarter: str | None = None
    eps_estimate: float | None = None
    eps_actual: float | None = None
    eps_surprise: float | None = None
    revenue_estimate: float | None = None
    revenue_actual: float | None = None
    revenue_surprise: float | None = None

