from abc import ABC, abstractmethod
from app.services.ai.types import AIPayload, AIResponse

class BaseProvider(ABC):
    
    @property
    @abstractmethod
    def provider_name(self) -> str:
        pass

    @abstractmethod
    async def generate(self, payload: AIPayload) -> AIResponse:
        """Execute the AI request and return a standardized response."""
        pass
