from pydantic import BaseModel
from typing import Dict, Any, List, Optional

class AIPayload(BaseModel):
    system_prompt: str
    user_prompt: str
    model: str
    json_mode: bool = False
    temperature: float = 0.7
    max_tokens: Optional[int] = None
    messages: Optional[List[Dict[str, str]]] = None

class AIResponse(BaseModel):
    content: str
    provider: str
    model: str
    execution_time_ms: int
    success: bool
    error: Optional[str] = None
