from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from app.schemas.schemas import *
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIPayload
from app.services.ai.prompts.templates import PromptBuilder
import asyncio
import json
import httpx
from app.services.validators import validate_code
from app.core.logging import logger

router = APIRouter()

@router.post("/api/scan-dependencies", response_model=DependencyOutput)
async def scan_dependencies(payload: DependencyInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are a security expert specializing in dependency analysis.
Analyze the dependency manifest for security risks, outdated packages, and known vulnerabilities.
Return ONLY valid JSON:
{
  "dependencies": [
    {
      "name": "package-name",
      "version": "x.x.x",
      "risk": "critical|high|medium|low|safe",
      "reason": "why this is a risk",
      "recommendation": "what to do",
      "cve": "CVE-XXXX-XXXX or empty string"
    }
  ],
  "overallRisk": "critical|high|medium|low|safe",
  "summary": "overall assessment"
}''', user_prompt=f"Analyze this {payload.ecosystem} dependency manifest:\n\n{payload.manifest}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="analyzer")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse dependency scan")
        return {
            "dependencies": parsed.get("dependencies", []),
            "overallRisk": parsed.get("overallRisk", "medium"),
            "summary": parsed.get("summary", "Scan complete.")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dependency scan failed: {str(e)}")

# ── NEW: Architecture Diagram ─────────────────────────────────────────────────

@router.post("/api/generate-diagram", response_model=DiagramOutput)
async def generate_diagram(payload: DiagramInput):
    try:
        payload_ai = AIPayload(system_prompt=f'''You are an expert software architect who creates clear Mermaid.js diagrams.
Generate a {payload.diagramType} diagram that accurately represents the code structure and flow.
Return ONLY valid JSON:
{{
  "mermaid": "valid mermaid diagram code starting with graph TD or sequenceDiagram etc",
  "description": "what the diagram shows"
}}
IMPORTANT: The mermaid field must be valid Mermaid syntax. Use simple node IDs without spaces.''', user_prompt=f"Create a {payload.diagramType} diagram for this code:\n\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="analyzer")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to generate diagram")
        return {
            "mermaid": parsed.get("mermaid", "graph TD\n  A[Error] --> B[Could not generate]"),
            "description": parsed.get("description", "Architecture diagram")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Diagram generation failed: {str(e)}")

# ── NEW: Advanced Documentation Generator ────────────────────────────────────