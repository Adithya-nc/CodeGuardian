
from fastapi import (
    APIRouter,
)

from app.schemas.schemas import *
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIPayload

router = APIRouter()


@router.post("/api/code-chat", response_model=ChatOutput)
async def code_chat(payload: ChatInput):
    try:
        messages = [
            {
                "role": "system",
                "content": "You are CodeGuardian, an elite AI code architect.",
            }
        ]
        for msg in payload.history or []:
            messages.append(
                {"role": msg.get("role", "user"), "content": msg.get("content", "")}
            )
        messages.append(
            {
                "role": "user",
                "content": f"""Code:
```
{payload.code}
```

Context: {payload.context}

Question: {payload.question}""",
            }
        )
        req = AIPayload(
            system_prompt="You are CodeGuardian, an elite AI code architect.",
            user_prompt="",
            messages=messages,
        )
        res = await orchestrator.execute(req, feature="assistant")
        return {"response": res.content or "I could not generate a response."}
    except Exception as e:
        return {"response": f"Error: {str(e)}"}
