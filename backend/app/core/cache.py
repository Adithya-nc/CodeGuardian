import json
from typing import Any, Optional
import redis.asyncio as redis
from app.core.config import settings
from app.core.logging import logger

class CacheManager:
    """Enterprise caching layer using Redis asyncio."""
    
    def __init__(self):
        self.redis = None

    async def connect(self):
        if not self.redis:
            try:
                self.redis = redis.from_url(settings.REDIS_URL, decode_responses=True)
                # Test connection
                await self.redis.ping()
                logger.info(f"Connected to Redis cache at {settings.REDIS_URL}")
            except Exception as e:
                logger.error(f"Failed to connect to Redis: {e}")
                self.redis = None

    async def close(self):
        if self.redis:
            await self.redis.close()
            logger.info("Closed Redis connection")

    async def get(self, key: str) -> Optional[Any]:
        if not self.redis:
            return None
        try:
            val = await self.redis.get(key)
            if val:
                return json.loads(val)
        except Exception as e:
            logger.warning(f"Cache get failed for key {key}: {e}")
        return None

    async def set(self, key: str, value: Any, expire_secs: int = 3600) -> bool:
        if not self.redis:
            return False
        try:
            val = json.dumps(value)
            await self.redis.set(key, val, ex=expire_secs)
            return True
        except Exception as e:
            logger.warning(f"Cache set failed for key {key}: {e}")
            return False

    async def delete(self, key: str) -> bool:
        if not self.redis:
            return False
        try:
            await self.redis.delete(key)
            return True
        except Exception as e:
            logger.warning(f"Cache delete failed for key {key}: {e}")
            return False

# Global cache instance
cache = CacheManager()
