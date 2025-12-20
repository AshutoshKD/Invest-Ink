"""
Sentiment Analysis Module.

Analyzes market sentiment from multiple sources:
- News articles
- Social media mentions
- Analyst ratings
- Market indicators (VIX, put/call ratio)

Uses NLP and VADER sentiment for accurate sentiment scoring.
"""

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import Enum
from typing import Any

import requests
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from invest_ink.config import settings

logger = logging.getLogger(__name__)


class SentimentLevel(Enum):
    """Sentiment classification levels."""
    VERY_BULLISH = "very_bullish"
    BULLISH = "bullish"
    NEUTRAL = "neutral"
    BEARISH = "bearish"
    VERY_BEARISH = "very_bearish"


@dataclass
class NewsSentiment:
    """Sentiment from a news article."""
    title: str
    source: str
    published_at: datetime | None
    sentiment_score: float  # -1 to +1
    relevance: float  # 0 to 1
    url: str | None = None


@dataclass
class SentimentSummary:
    """Comprehensive sentiment analysis summary."""
    symbol: str
    
    # Overall sentiment
    overall_sentiment: SentimentLevel
    overall_score: float  # -100 to +100
    confidence: float  # 0 to 100
    
    # Component scores
    news_sentiment: float
    social_sentiment: float | None
    analyst_sentiment: float | None
    market_sentiment: float
    
    # Recent news
    recent_news: list[NewsSentiment]
    
    # Key insights
    key_themes: list[str]
    sentiment_trend: str  # "improving", "stable", "declining"
    
    # Warning signals
    warnings: list[str]


class SentimentAnalyzer:
    """
    Multi-source sentiment analysis engine.
    
    Combines sentiment from:
    - News articles (using VADER NLP)
    - Market indicators
    - Volume patterns
    """

    def __init__(self):
        self.vader = SentimentIntensityAnalyzer()
        self._news_cache: dict[str, tuple[datetime, list[NewsSentiment]]] = {}
        self._cache_ttl = timedelta(minutes=30)

    def analyze(
        self,
        symbol: str,
        news_headlines: list[str] | None = None,
        include_market_sentiment: bool = True,
    ) -> SentimentSummary:
        """
        Perform comprehensive sentiment analysis.
        
        Args:
            symbol: Stock ticker symbol
            news_headlines: Optional list of news headlines to analyze
            include_market_sentiment: Whether to include market-wide sentiment
            
        Returns:
            SentimentSummary with all sentiment scores
        """
        # Analyze news sentiment
        news_sentiment_score, recent_news = self._analyze_news_sentiment(
            symbol, news_headlines
        )
        
        # Get market-wide sentiment
        market_sentiment_score = 0.0
        if include_market_sentiment:
            market_sentiment_score = self._get_market_sentiment()
        
        # Combine scores (weighted average)
        weights = {"news": 0.6, "market": 0.4}
        overall_score = (
            news_sentiment_score * weights["news"] +
            market_sentiment_score * weights["market"]
        )
        
        # Determine sentiment level
        sentiment_level = self._score_to_level(overall_score)
        
        # Calculate confidence based on data availability
        confidence = self._calculate_confidence(recent_news, news_headlines)
        
        # Extract key themes
        key_themes = self._extract_themes(recent_news)
        
        # Determine sentiment trend
        sentiment_trend = self._determine_trend(recent_news)
        
        # Generate warnings
        warnings = self._generate_warnings(
            overall_score, news_sentiment_score, market_sentiment_score
        )
        
        return SentimentSummary(
            symbol=symbol,
            overall_sentiment=sentiment_level,
            overall_score=overall_score,
            confidence=confidence,
            news_sentiment=news_sentiment_score,
            social_sentiment=None,  # Would require social media API
            analyst_sentiment=None,  # Would require analyst data API
            market_sentiment=market_sentiment_score,
            recent_news=recent_news,
            key_themes=key_themes,
            sentiment_trend=sentiment_trend,
            warnings=warnings,
        )

    def _analyze_news_sentiment(
        self,
        symbol: str,
        headlines: list[str] | None = None,
    ) -> tuple[float, list[NewsSentiment]]:
        """Analyze sentiment from news headlines."""
        recent_news = []
        
        if headlines:
            # Analyze provided headlines
            for headline in headlines:
                sentiment = self._analyze_text(headline)
                recent_news.append(NewsSentiment(
                    title=headline,
                    source="provided",
                    published_at=datetime.now(),
                    sentiment_score=sentiment,
                    relevance=0.8,
                ))
        else:
            # Try to fetch news (if API key available)
            if settings.news_api_key:
                recent_news = self._fetch_news(symbol)
        
        if not recent_news:
            return 0.0, []
        
        # Calculate weighted average sentiment
        total_weight = sum(n.relevance for n in recent_news)
        if total_weight > 0:
            weighted_sentiment = sum(
                n.sentiment_score * n.relevance for n in recent_news
            ) / total_weight
        else:
            weighted_sentiment = 0.0
        
        # Scale to -100 to +100
        scaled_score = weighted_sentiment * 100
        
        return scaled_score, recent_news

    def _analyze_text(self, text: str) -> float:
        """
        Analyze sentiment of text using VADER.
        
        Returns score from -1 (very negative) to +1 (very positive).
        """
        scores = self.vader.polarity_scores(text)
        return scores["compound"]

    def _fetch_news(self, symbol: str) -> list[NewsSentiment]:
        """Fetch news from News API (if configured)."""
        if not settings.news_api_key:
            return []
        
        # Check cache
        cache_key = symbol.upper()
        if cache_key in self._news_cache:
            cached_time, cached_news = self._news_cache[cache_key]
            if datetime.now() - cached_time < self._cache_ttl:
                return cached_news
        
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "q": symbol,
                "apiKey": settings.news_api_key,
                "language": "en",
                "sortBy": "publishedAt",
                "pageSize": 20,
            }
            
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            news_items = []
            for article in data.get("articles", []):
                title = article.get("title", "")
                if not title:
                    continue
                
                sentiment = self._analyze_text(title)
                
                # Calculate relevance based on title mention
                relevance = 1.0 if symbol.upper() in title.upper() else 0.6
                
                published_at = None
                if article.get("publishedAt"):
                    try:
                        published_at = datetime.fromisoformat(
                            article["publishedAt"].replace("Z", "+00:00")
                        )
                    except ValueError:
                        pass
                
                news_items.append(NewsSentiment(
                    title=title,
                    source=article.get("source", {}).get("name", "Unknown"),
                    published_at=published_at,
                    sentiment_score=sentiment,
                    relevance=relevance,
                    url=article.get("url"),
                ))
            
            # Cache results
            self._news_cache[cache_key] = (datetime.now(), news_items)
            
            return news_items
            
        except Exception as e:
            logger.warning(f"Failed to fetch news for {symbol}: {e}")
            return []

    def _get_market_sentiment(self) -> float:
        """
        Get overall market sentiment based on VIX and market indicators.
        
        Returns score from -100 to +100.
        """
        try:
            import yfinance as yf
            
            # Get VIX (Fear Index)
            vix = yf.Ticker("^VIX")
            vix_data = vix.history(period="5d")
            
            if vix_data.empty:
                return 0.0
            
            current_vix = vix_data["Close"].iloc[-1]
            
            # VIX interpretation:
            # < 15: Low fear (bullish)
            # 15-20: Normal
            # 20-25: Elevated fear
            # 25-30: High fear
            # > 30: Extreme fear (bearish)
            
            if current_vix < 15:
                vix_sentiment = 60
            elif current_vix < 20:
                vix_sentiment = 30
            elif current_vix < 25:
                vix_sentiment = 0
            elif current_vix < 30:
                vix_sentiment = -30
            else:
                vix_sentiment = -60
            
            # Get S&P 500 trend for additional context
            spy = yf.Ticker("SPY")
            spy_data = spy.history(period="1mo")
            
            if not spy_data.empty and len(spy_data) > 5:
                current_price = spy_data["Close"].iloc[-1]
                price_5d_ago = spy_data["Close"].iloc[-5]
                price_20d_ago = spy_data["Close"].iloc[0] if len(spy_data) >= 20 else spy_data["Close"].iloc[0]
                
                short_term_trend = (current_price - price_5d_ago) / price_5d_ago * 100
                long_term_trend = (current_price - price_20d_ago) / price_20d_ago * 100
                
                trend_sentiment = (short_term_trend * 3 + long_term_trend) / 4 * 10
                trend_sentiment = max(-40, min(40, trend_sentiment))
            else:
                trend_sentiment = 0
            
            # Combine VIX and trend sentiment
            market_sentiment = vix_sentiment * 0.6 + trend_sentiment * 0.4
            
            return max(-100, min(100, market_sentiment))
            
        except Exception as e:
            logger.warning(f"Failed to get market sentiment: {e}")
            return 0.0

    def _score_to_level(self, score: float) -> SentimentLevel:
        """Convert numeric score to sentiment level."""
        if score >= 50:
            return SentimentLevel.VERY_BULLISH
        elif score >= 20:
            return SentimentLevel.BULLISH
        elif score > -20:
            return SentimentLevel.NEUTRAL
        elif score > -50:
            return SentimentLevel.BEARISH
        else:
            return SentimentLevel.VERY_BEARISH

    def _calculate_confidence(
        self,
        news: list[NewsSentiment],
        provided_headlines: list[str] | None,
    ) -> float:
        """Calculate confidence in sentiment analysis."""
        base_confidence = 50  # Base confidence
        
        # More news = higher confidence
        news_bonus = min(30, len(news) * 3)
        
        # Provided headlines = slightly lower confidence (may be curated)
        if provided_headlines:
            base_confidence -= 10
        
        # Consistency bonus (if sentiments agree)
        if news:
            sentiments = [n.sentiment_score for n in news]
            avg = sum(sentiments) / len(sentiments)
            variance = sum((s - avg) ** 2 for s in sentiments) / len(sentiments)
            consistency_bonus = max(0, 20 - variance * 50)
        else:
            consistency_bonus = 0
        
        return min(100, base_confidence + news_bonus + consistency_bonus)

    def _extract_themes(self, news: list[NewsSentiment]) -> list[str]:
        """Extract key themes from news headlines."""
        themes = set()
        
        positive_words = {
            "growth", "profit", "beat", "exceed", "surge", "rally",
            "upgrade", "bullish", "record", "strong", "gain"
        }
        negative_words = {
            "loss", "decline", "miss", "fall", "drop", "concern",
            "downgrade", "bearish", "weak", "cut", "warning"
        }
        
        for n in news[:10]:  # Top 10 news
            title_lower = n.title.lower()
            
            for word in positive_words:
                if word in title_lower:
                    themes.add(f"Positive: {word.capitalize()} mentioned")
                    break
            
            for word in negative_words:
                if word in title_lower:
                    themes.add(f"Negative: {word.capitalize()} mentioned")
                    break
        
        return list(themes)[:5]

    def _determine_trend(self, news: list[NewsSentiment]) -> str:
        """Determine if sentiment is improving, stable, or declining."""
        if len(news) < 3:
            return "stable"
        
        # Sort by date
        sorted_news = sorted(
            [n for n in news if n.published_at],
            key=lambda x: x.published_at or datetime.min
        )
        
        if len(sorted_news) < 3:
            return "stable"
        
        # Compare recent vs older sentiment
        mid_point = len(sorted_news) // 2
        older_sentiment = sum(n.sentiment_score for n in sorted_news[:mid_point]) / mid_point
        recent_sentiment = sum(n.sentiment_score for n in sorted_news[mid_point:]) / (len(sorted_news) - mid_point)
        
        diff = recent_sentiment - older_sentiment
        
        if diff > 0.2:
            return "improving"
        elif diff < -0.2:
            return "declining"
        else:
            return "stable"

    def _generate_warnings(
        self,
        overall: float,
        news: float,
        market: float,
    ) -> list[str]:
        """Generate warning signals."""
        warnings = []
        
        if market < -40:
            warnings.append("⚠️ Market-wide fear is elevated (high VIX)")
        
        if news < -40:
            warnings.append("⚠️ Predominantly negative news coverage")
        
        if abs(overall - news) > 30:
            warnings.append("⚠️ Stock sentiment diverging from market sentiment")
        
        return warnings

    def analyze_text_batch(self, texts: list[str]) -> list[float]:
        """Analyze sentiment of multiple texts efficiently."""
        return [self._analyze_text(text) for text in texts]

    def get_quick_sentiment(self, symbol: str) -> dict[str, Any]:
        """Get quick sentiment score."""
        try:
            analysis = self.analyze(symbol)
            return {
                "sentiment": analysis.overall_sentiment.value,
                "score": analysis.overall_score,
                "confidence": analysis.confidence,
                "trend": analysis.sentiment_trend,
            }
        except Exception as e:
            logger.error(f"Error in quick sentiment: {e}")
            return {
                "sentiment": "neutral",
                "score": 0,
                "confidence": 0,
                "trend": "stable",
            }


# Global instance
sentiment_analyzer = SentimentAnalyzer()

