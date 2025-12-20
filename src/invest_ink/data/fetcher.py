"""
Data fetching layer with multi-source support and intelligent caching.

This module handles all external data retrieval with:
- Multiple data source fallbacks
- Intelligent caching to reduce API calls
- Rate limiting and retry logic
- Data validation and normalization
"""

import logging
from datetime import datetime, date, timedelta
from typing import Any

import pandas as pd
import yfinance as yf
from cachetools import TTLCache
from tenacity import retry, stop_after_attempt, wait_exponential

from invest_ink.config import settings
from invest_ink.data.models import (
    StockData,
    HistoricalData,
    HistoricalBar,
    FundamentalData,
    NewsArticle,
)

logger = logging.getLogger(__name__)


class DataFetcher:
    """
    Multi-source data fetcher with caching and fallback support.
    
    Primary source: Yahoo Finance (free, reliable)
    Secondary sources: Alpha Vantage, Polygon (with API keys)
    """

    def __init__(self):
        # Initialize caches
        self._quote_cache: TTLCache = TTLCache(
            maxsize=1000, ttl=settings.cache_ttl_quotes
        )
        self._historical_cache: TTLCache = TTLCache(
            maxsize=500, ttl=settings.cache_ttl_historical
        )
        self._fundamental_cache: TTLCache = TTLCache(
            maxsize=500, ttl=settings.cache_ttl_fundamentals
        )

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
    )
    def get_quote(self, symbol: str) -> StockData:
        """
        Get real-time quote for a symbol.
        
        Args:
            symbol: Stock ticker symbol
            
        Returns:
            StockData with current price and market data
        """
        symbol = symbol.upper().strip()
        
        # Check cache
        if symbol in self._quote_cache:
            logger.debug(f"Cache hit for quote: {symbol}")
            return self._quote_cache[symbol]

        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info

            stock_data = StockData(
                symbol=symbol,
                name=info.get("shortName") or info.get("longName"),
                price=info.get("currentPrice") or info.get("regularMarketPrice", 0),
                change=info.get("regularMarketChange", 0),
                change_percent=info.get("regularMarketChangePercent", 0),
                volume=info.get("regularMarketVolume", 0),
                market_cap=info.get("marketCap"),
                pe_ratio=info.get("trailingPE"),
                dividend_yield=info.get("dividendYield"),
                fifty_two_week_high=info.get("fiftyTwoWeekHigh"),
                fifty_two_week_low=info.get("fiftyTwoWeekLow"),
            )

            self._quote_cache[symbol] = stock_data
            return stock_data

        except Exception as e:
            logger.error(f"Error fetching quote for {symbol}: {e}")
            raise

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
    )
    def get_historical(
        self,
        symbol: str,
        start_date: date | None = None,
        end_date: date | None = None,
        period: str | None = None,
        interval: str = "1d",
    ) -> HistoricalData:
        """
        Get historical price data.
        
        Args:
            symbol: Stock ticker symbol
            start_date: Start date for data
            end_date: End date for data  
            period: Alternative to dates (e.g., "1y", "2y", "5y", "max")
            interval: Data interval ("1d", "1wk", "1mo")
            
        Returns:
            HistoricalData with OHLCV bars
        """
        symbol = symbol.upper().strip()
        
        # Build cache key
        cache_key = f"{symbol}_{start_date}_{end_date}_{period}_{interval}"
        if cache_key in self._historical_cache:
            logger.debug(f"Cache hit for historical: {cache_key}")
            return self._historical_cache[cache_key]

        try:
            ticker = yf.Ticker(symbol)

            if period:
                df = ticker.history(period=period, interval=interval)
            else:
                if not start_date:
                    start_date = date.today() - timedelta(days=365 * 2)
                if not end_date:
                    end_date = date.today()
                df = ticker.history(
                    start=start_date.isoformat(),
                    end=end_date.isoformat(),
                    interval=interval,
                )

            if df.empty:
                raise ValueError(f"No historical data found for {symbol}")

            # Convert to our model
            bars = []
            for idx, row in df.iterrows():
                bar_date = idx.date() if hasattr(idx, "date") else idx
                bars.append(
                    HistoricalBar(
                        date=bar_date,
                        open=float(row["Open"]),
                        high=float(row["High"]),
                        low=float(row["Low"]),
                        close=float(row["Close"]),
                        volume=int(row["Volume"]),
                        adjusted_close=float(row.get("Adj Close", row["Close"])),
                    )
                )

            historical = HistoricalData(
                symbol=symbol,
                bars=bars,
                start_date=bars[0].date,
                end_date=bars[-1].date,
                interval=interval,
            )

            self._historical_cache[cache_key] = historical
            return historical

        except Exception as e:
            logger.error(f"Error fetching historical data for {symbol}: {e}")
            raise

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
    )
    def get_fundamentals(self, symbol: str) -> FundamentalData:
        """
        Get fundamental financial data for a stock.
        
        Args:
            symbol: Stock ticker symbol
            
        Returns:
            FundamentalData with financial metrics
        """
        symbol = symbol.upper().strip()
        
        if symbol in self._fundamental_cache:
            logger.debug(f"Cache hit for fundamentals: {symbol}")
            return self._fundamental_cache[symbol]

        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info

            fundamentals = FundamentalData(
                symbol=symbol,
                name=info.get("shortName") or info.get("longName"),
                sector=info.get("sector"),
                industry=info.get("industry"),
                # Valuation
                market_cap=info.get("marketCap"),
                enterprise_value=info.get("enterpriseValue"),
                pe_ratio=info.get("trailingPE"),
                forward_pe=info.get("forwardPE"),
                peg_ratio=info.get("pegRatio"),
                price_to_book=info.get("priceToBook"),
                price_to_sales=info.get("priceToSalesTrailing12Months"),
                # Profitability
                profit_margin=info.get("profitMargins"),
                operating_margin=info.get("operatingMargins"),
                return_on_equity=info.get("returnOnEquity"),
                return_on_assets=info.get("returnOnAssets"),
                # Growth
                revenue_growth=info.get("revenueGrowth"),
                earnings_growth=info.get("earningsGrowth"),
                revenue=info.get("totalRevenue"),
                gross_profit=info.get("grossProfits"),
                ebitda=info.get("ebitda"),
                net_income=info.get("netIncomeToCommon"),
                eps=info.get("trailingEps"),
                # Dividends
                dividend_yield=info.get("dividendYield"),
                dividend_rate=info.get("dividendRate"),
                payout_ratio=info.get("payoutRatio"),
                # Financial Health
                total_cash=info.get("totalCash"),
                total_debt=info.get("totalDebt"),
                debt_to_equity=info.get("debtToEquity"),
                current_ratio=info.get("currentRatio"),
                quick_ratio=info.get("quickRatio"),
                free_cash_flow=info.get("freeCashflow"),
                # Other
                beta=info.get("beta"),
                shares_outstanding=info.get("sharesOutstanding"),
                float_shares=info.get("floatShares"),
                short_ratio=info.get("shortRatio"),
            )

            self._fundamental_cache[symbol] = fundamentals
            return fundamentals

        except Exception as e:
            logger.error(f"Error fetching fundamentals for {symbol}: {e}")
            raise

    def get_multiple_quotes(self, symbols: list[str]) -> dict[str, StockData]:
        """Get quotes for multiple symbols efficiently."""
        results = {}
        for symbol in symbols:
            try:
                results[symbol] = self.get_quote(symbol)
            except Exception as e:
                logger.warning(f"Failed to get quote for {symbol}: {e}")
        return results

    def get_dataframe(
        self,
        symbol: str,
        start_date: date | None = None,
        end_date: date | None = None,
        period: str = "2y",
    ) -> pd.DataFrame:
        """
        Get historical data as a pandas DataFrame.
        
        This is useful for analysis and ML models.
        """
        historical = self.get_historical(
            symbol=symbol,
            start_date=start_date,
            end_date=end_date,
            period=period if not start_date else None,
        )

        data = {
            "date": [bar.date for bar in historical.bars],
            "open": [bar.open for bar in historical.bars],
            "high": [bar.high for bar in historical.bars],
            "low": [bar.low for bar in historical.bars],
            "close": [bar.close for bar in historical.bars],
            "volume": [bar.volume for bar in historical.bars],
        }

        df = pd.DataFrame(data)
        df.set_index("date", inplace=True)
        return df

    def get_market_indices(self) -> dict[str, StockData]:
        """Get major market indices."""
        indices = ["^GSPC", "^DJI", "^IXIC", "^RUT", "^VIX"]
        return self.get_multiple_quotes(indices)

    def search_symbols(self, query: str, limit: int = 10) -> list[dict[str, Any]]:
        """Search for symbols matching a query."""
        try:
            # Use yfinance's search functionality
            results = []
            # This is a simple implementation - in production you'd use
            # a proper symbol lookup API
            ticker = yf.Ticker(query.upper())
            info = ticker.info
            if info.get("symbol"):
                results.append({
                    "symbol": info.get("symbol"),
                    "name": info.get("shortName") or info.get("longName"),
                    "type": info.get("quoteType"),
                    "exchange": info.get("exchange"),
                })
            return results[:limit]
        except Exception:
            return []

    def clear_cache(self):
        """Clear all caches."""
        self._quote_cache.clear()
        self._historical_cache.clear()
        self._fundamental_cache.clear()
        logger.info("All caches cleared")


# Global instance
data_fetcher = DataFetcher()

