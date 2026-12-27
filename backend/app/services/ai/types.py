from pydantic import BaseModel, Field


class AIPayload(BaseModel):
    system_prompt: str
    user_prompt: str
    json_mode: bool = False
    wait_for_quota: bool = False
    response_schema: type[BaseModel] | None = Field(default=None, exclude=True)
    temperature: float = 0.7
    max_tokens: int | None = None
    messages: list[dict[str, str]] | None = None


class AIResponse(BaseModel):
    content: str
    provider: str
    model: str
    execution_time_ms: int
    success: bool
    error: str | None = None
