import asyncio
import json
import re
from typing import Dict, Any, List, Optional
from app.core.logging import logger
from app.services.ai.types import AIPayload, AIResponse
from app.services.ai.providers.base import BaseProvider
from app.services.ai.providers.groq import GroqProvider
from app.services.ai.providers.cerebras import CerebrasProvider
from app.services.ai.providers.sambanova import SambaNovaProvider
from app.core.config import settings

class AIProviderManager:
    def __init__(self):
        # Register providers
        self.providers: Dict[str, BaseProvider] = {
            "groq": GroqProvider(),
            "cerebras": CerebrasProvider(),
            "sambanova": SambaNovaProvider()
        }
        
        # Feature to provider mapping
        self.feature_mapping = {
            "analyzer": "groq",
            "generator": "cerebras",
            "assistant": "sambanova"
        }
        
        # Define fallback chain
        self.fallback_chain = ["groq", "cerebras", "sambanova"]

    def _extract_json(self, content: str) -> Optional[Dict]:
        """Robustly extract the first JSON object from an LLM response."""
        try:
            return json.loads(content)
        except Exception:
            pass
        try:
            match = re.search(r"\{[\s\S]*\}", content)
            if match:
                return json.loads(match.group(0))
        except Exception:
            pass
        try:
            match = re.search(r"\[[\s\S]*\]", content)
            if match:
                return {"items": json.loads(match.group(0))}
        except Exception:
            pass
        return None

    async def execute(
        self, 
        payload: AIPayload, 
        feature: str = "analyzer"
    ) -> AIResponse:
        """
        Executes an AI request with feature-based routing, retries, and fallbacks.
        Pipeline: Feature Mapping -> Provider Selection -> Execution -> Retry -> Fallback -> Response Validation
        """
        primary_provider = self.feature_mapping.get(feature, settings.AI_DEFAULT_PROVIDER)
        retries = settings.AI_MAX_RETRIES
        
        logger.info(f"AI Manager routing feature '{feature}' to primary provider: {primary_provider}, Model: {payload.model}")
        
        # Setup provider chain starting with primary
        chain = [primary_provider]
        if settings.AI_ENABLE_FALLBACK:
            chain += [p for p in self.fallback_chain if p != primary_provider]
        
        for provider_name in chain:
            provider = self.providers.get(provider_name)
            if not provider:
                continue
                
            for attempt in range(retries + 1):
                logger.info(f"Attempt {attempt + 1}/{retries + 1} with provider: {provider_name}")
                response = await provider.generate(payload)
                
                if response.success:
                    # Validate JSON if json_mode is requested
                    if payload.json_mode:
                        parsed = self._extract_json(response.content)
                        if parsed is None:
                            logger.warning(f"Provider {provider_name} failed JSON validation on attempt {attempt + 1}")
                            response.success = False
                            response.error = "Failed to parse JSON response"
                            # Allow retry
                        else:
                            # Save successful json to a custom attribute for easy access
                            response.content = json.dumps(parsed)
                            self._save_history(payload, response)
                            return response
                    else:
                        self._save_history(payload, response)
                        return response
                
                logger.warning(f"Provider {provider_name} attempt {attempt + 1} failed: {response.error}")
                if attempt < retries:
                    await asyncio.sleep(2 ** attempt) # Exponential backoff
            
            logger.error(f"Provider {provider_name} exhausted all retries.")
            # Move to next provider in fallback chain
            
        logger.error("All providers in the fallback chain failed.")
        return AIResponse(
            content="",
            provider="orchestrator",
            model=payload.model,
            execution_time_ms=0,
            success=False,
            error="All configured AI providers failed to generate a response."
        )

    def _save_history(self, payload: AIPayload, response: AIResponse):
        """Simulate saving history to database (Phase 18 preparation)"""
        logger.info(f"Saved AI History | Provider: {response.provider} | Execution Time: {response.execution_time_ms}ms")

orchestrator = AIProviderManager()
