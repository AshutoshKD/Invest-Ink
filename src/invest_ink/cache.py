"""
Redis caching for Invest-Ink API.

Caches expensive computations like technical analysis, signals, and predictions.
"""

import json
import os
import logging
from datetime import datetime
from functools import wraps
from typing import Any, Callable, Optional

logger = logging.getLogger(__name__)

# Try to import redis, but make it optional
try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    logger.warning("Redis not installed. Caching disabled.")


class Cache:
    """Simple Redis cache with TTL support."""
    
    def __init__(self):
        self.client: Optional[redis.Redis] = None
        self._connect()
    
    def _connect(self):
        """Connect to Redis if available."""
        if not REDIS_AVAILABLE:
            return
            
        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        try:
            self.client = redis.from_url(redis_url, decode_responses=True)
            self.client.ping()
            logger.info(f"Connected to Redis at {redis_url}")
        except Exception as e:
            logger.warning(f"Could not connect to Redis: {e}. Caching disabled.")
            self.client = None
    
    def get(self, key: str) -> Optional[dict]:
        """Get cached value."""
        if not self.client:
            return None
        try:
            data = self.client.get(key)
            if data:
                return json.loads(data)
        except Exception as e:
            logger.warning(f"Cache get error: {e}")
        return None
    
    def set(self, key: str, value: dict, ttl: int = 300) -> bool:
        """Set cached value with TTL (default 5 minutes)."""
        if not self.client:
            return False
        try:
            self.client.setex(key, ttl, json.dumps(value, default=str))
            return True
        except Exception as e:
            logger.warning(f"Cache set error: {e}")
        return False
    
    def delete(self, key: str) -> bool:
        """Delete cached value."""
        if not self.client:
            return False
        try:
            self.client.delete(key)
            return True
        except Exception as e:
            logger.warning(f"Cache delete error: {e}")
        return False
    
    def is_available(self) -> bool:
        """Check if cache is available."""
        return self.client is not None


# Global cache instance
cache = Cache()


# Cache TTLs (in seconds)
CACHE_TTL = {
    "quote": 60,          # 1 minute - real-time data
    "technical": 300,      # 5 minutes
    "fundamental": 3600,   # 1 hour - doesn't change often
    "sentiment": 600,      # 10 minutes
    "signal": 300,         # 5 minutes
    "prediction": 1800,    # 30 minutes - expensive to compute
    "risk": 600,           # 10 minutes
    "scan": 300,           # 5 minutes
}


def cache_key(prefix: str, *args, **kwargs) -> str:
    """Generate cache key from prefix and arguments."""
    parts = [prefix] + [str(a) for a in args]
    if kwargs:
        parts.extend(f"{k}={v}" for k, v in sorted(kwargs.items()))
    return ":".join(parts)


def cached(prefix: str, ttl: Optional[int] = None):
    """
    Decorator to cache function results.
    
    Usage:
        @cached("technical", ttl=300)
        def get_technical_analysis(symbol: str):
            ...
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Generate cache key
            key = cache_key(prefix, *args, **kwargs)
            
            # Try to get from cache
            cached_result = cache.get(key)
            if cached_result is not None:
                logger.debug(f"Cache HIT: {key}")
                return cached_result
            
            logger.debug(f"Cache MISS: {key}")
            
            # Call the function
            result = func(*args, **kwargs)
            
            # Store in cache
            cache_ttl = ttl or CACHE_TTL.get(prefix, 300)
            cache.set(key, result, cache_ttl)
            
            return result
        return wrapper
    return decorator

