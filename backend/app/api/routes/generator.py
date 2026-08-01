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

@router.post("/api/generate-tests-advanced")
async def generate_tests_advanced(payload: CodeInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are a senior QA engineer and test automation expert.
Generate comprehensive tests including: unit tests, edge cases, error scenarios, mocks, and integration tests where applicable.
Return ONLY valid JSON:
{
  "unitTests": "complete unit test file content",
  "integrationTests": "integration tests if applicable",
  "testDescription": "what tests cover",
  "framework": "jest|vitest|pytest|go test etc",
  "coverage": "estimated coverage percentage"
}''', user_prompt=f"Generate comprehensive tests for:\n```\n{payload.code}\n```", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to generate tests")
        return parsed
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Test generation failed: {str(e)}")

# ── Existing Endpoints (preserved) ────────────────────────────────────────────

@router.post("/api/generate-code-explanations", response_model=ExplanationOutput)
async def generate_code_explanations(payload: ExplanationInput):
    try:
        req = AIPayload(
            system_prompt=PromptBuilder.build_explanation(),
            user_prompt=f"""Code:
{payload.code}

Findings:
{payload.analysis}""",
            model="llama-3.3-70b-versatile",
            json_mode=True
        )
        res = await orchestrator.execute(req)
        if not res.success:
            raise HTTPException(status_code=500, detail=res.error)
        parsed = json.loads(res.content)
        return {"explanation": parsed.get("explanation", "No explanation available.")}
    except Exception:
        return {"explanation": "Failed to generate explanation."}


@router.post("/api/generate-documentation", response_model=DocumentationOutput)
async def generate_documentation(payload: CodeInput):
    try:
        payload_ai = AIPayload(system_prompt='Add comprehensive JSDoc/TSDoc/docstrings to code. Also generate a brief README section. Return JSON: {"documentedCode": "...", "readme": "...", "explanation": "..."}', user_prompt=f"Document this code thoroughly:\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "documentedCode": parsed.get("documentedCode", payload.code),
            "readme": parsed.get("readme", ""),
            "explanation": parsed.get("explanation", "Documentation applied.")
        }
    except HTTPException:
        raise
    except Exception:
        return {"documentedCode": payload.code, "readme": "", "explanation": "Failed to generate docs."}


@router.post("/api/generate-perfect-code", response_model=PerfectCodeOutput)
async def generate_perfect_code(payload: CodeInput):
    try:
        def get_fallback(explanation):
            return {
                "success": False,
                "language": getattr(payload, "language", "auto") or "auto",
                "errors": [],
                "warnings": [],
                "fixes": [],
                "proposedFixes": [],
                "complexity": {"before": "", "after": ""},
                "performance": {"before": "", "after": ""},
                "security": {"before": "", "after": ""},
                "qualityScore": 0,
                "explanation": explanation,
                "perfectCode": getattr(payload, "code", "")
            }

        if not payload.code or not payload.code.strip():
            return get_fallback("Code is empty.")
        
        req = AIPayload(
            system_prompt=PromptBuilder.build_perfect_code(payload.optimization_mode, payload.preserve_style),
            user_prompt=f"Code to perfect:\n{payload.code}",
            model="llama-3.3-70b-versatile",
            json_mode=True,
            temperature=0.2
        )
        res = await orchestrator.execute(req)
        if not res.success:
            return get_fallback(f"Generation failed: {res.error}")
            
        parsed = json.loads(res.content)
        if not parsed.get("perfectCode"):
            parsed["perfectCode"] = payload.code # Fallback
            parsed["success"] = False
            
        # Ensure all required fields exist in parsed JSON to avoid validation errors
        fallback = get_fallback("Parsed response")
        for k, v in fallback.items():
            if k not in parsed:
                parsed[k] = v
                
        return parsed
    except Exception as e:
        return get_fallback(f"Error: {str(e)}")


@router.post("/api/generate-tests", response_model=TestsOutput)
async def generate_tests(payload: CodeInput):
    try:
        payload_ai = AIPayload(system_prompt='Generate comprehensive Vitest/Jest unit tests with describe blocks, edge cases, and mocks. Return JSON: {"tests": "...", "framework": "jest"}', user_prompt=f"Generate complete tests for:\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"tests": parsed.get("tests", "// Failed to generate tests."), "framework": parsed.get("framework", "jest")}
    except HTTPException:
        raise
    except Exception:
        return {"tests": "// Error generating tests.", "framework": "jest"}


@router.post("/api/generate-walkthrough", response_model=WalkthroughOutput)
async def generate_walkthrough(payload: CodeInput):
    try:
        payload_ai = AIPayload(system_prompt='Explain code execution step-by-step in a clear walkthrough. Use markdown formatting with headers and bullet points. Respond ONLY with JSON: {"walkthrough": "markdown string"}', user_prompt=f"Explain logic step by step:\n{payload.code}", model="llama-3.1-8b-instant", json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"walkthrough": parsed.get("walkthrough", "No walkthrough generated.")}
    except HTTPException:
        raise
    except Exception:
        return {"walkthrough": "Error generating walkthrough."}


@router.post("/api/refactor-code", response_model=RefactorOutput)
async def refactor_code(payload: RefactorInput):
    try:
        goal_ctx = f"Goal: {payload.goal}" if getattr(payload, "goal", None) else ""
        payload_ai = AIPayload(system_prompt='Refactor code to improve performance, readability, and maintainability. Return JSON: {"refactoredCode": "...", "explanation": "...", "improvements": ["list of specific improvements"]}', user_prompt=f"Refactor this:\n{payload.code}\n\nFindings:\n{payload.analysis}\n{goal_ctx}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "refactoredCode": parsed.get("refactoredCode", payload.code),
            "explanation": parsed.get("explanation", "Refactoring applied."),
            "improvements": parsed.get("improvements", [])
        }
    except HTTPException:
        raise
    except Exception:
        return {"refactoredCode": payload.code, "explanation": "Failed to refactor.", "improvements": []}


@router.post("/api/generate-project", response_model=GenerateProjectOutput)
async def generate_project(payload: GenerateProjectInput):
    try:
        features_str = ", ".join(payload.features) if getattr(payload, "features", None) else "None"
        payload_ai = AIPayload(system_prompt='''You are an expert software architect. Generate a complete, production-ready project structure.
Return a JSON object with this exact structure:
{
  "files": [
    {"filename": "path/to/file.ext", "content": "full file content", "language": "javascript|python|yaml|etc"}
  ],
  "summary": "What was built",
  "setupInstructions": "Step by step setup instructions in markdown"
}
Generate REAL, working code. Include: main app file, package/config file, README, .env.example, and at least 3-5 meaningful files.''', user_prompt=f"Generate a {payload.stack} project.\nDescription: {payload.description}\nFeatures to include: {features_str}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to generate project")
        return {
            "files": parsed.get("files", []),
            "summary": parsed.get("summary", "Project generated."),
            "setupInstructions": parsed.get("setupInstructions", "Run npm install && npm start")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

# ── NEW: Bug Fix Engine ────────────────────────────────────────────────────────

@router.post("/api/fix-bugs", response_model=BugFixOutput)
async def fix_bugs(payload: BugFixInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are an expert debugger. Fix the given code based on the error.
Return ONLY valid JSON:
{
  "fixedCode": "the complete fixed code",
  "explanation": "what was wrong and how it was fixed",
  "rootCause": "root cause of the bug",
  "changes": ["specific change 1", "specific change 2"]
}''', user_prompt=f"Code with bug:\n```\n{payload.code}\n```\n\nError:\n{payload.error}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse fix response")
        return {
            "fixedCode": parsed.get("fixedCode", payload.code),
            "explanation": parsed.get("explanation", "Fix applied."),
            "rootCause": parsed.get("rootCause", "Unknown"),
            "changes": parsed.get("changes", [])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bug fix failed: {str(e)}")

# ── NEW: Dependency Risk Scanner ──────────────────────────────────────────────

@router.post("/api/generate-docs", response_model=DocsOutput)
async def generate_docs(payload: DocsInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are a technical writer and code documentation expert.
Generate comprehensive documentation including JSDoc comments, README content, and OpenAPI specs where applicable.
Return ONLY valid JSON:
{
  "documentedCode": "code with inline documentation added",
  "readme": "full README.md content in markdown",
  "openapi": "OpenAPI YAML spec if applicable, else empty string",
  "explanation": "what documentation was generated"
}''', user_prompt=f"Generate {payload.docType} documentation for:\n\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to generate documentation")
        return {
            "documentedCode": parsed.get("documentedCode", payload.code),
            "readme": parsed.get("readme", ""),
            "openapi": parsed.get("openapi", ""),
            "explanation": parsed.get("explanation", "Documentation generated.")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Doc generation failed: {str(e)}")

# ── NEW: Code Quality Scorer ──────────────────────────────────────────────────

@router.post("/api/smart-refactor", response_model=RefactorOutput)
async def smart_refactor(payload: RefactorInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are a principal software engineer. Perform a context-aware, intelligent refactoring.
Apply SOLID principles, design patterns, and idiomatic conventions.
Return ONLY valid JSON:
{
  "refactoredCode": "complete refactored code",
  "explanation": "detailed explanation of all changes",
  "improvements": ["improvement 1", "improvement 2", "improvement 3"]
}''', user_prompt=f"Smart refactor this code:\n```\n{payload.code}\n```\nGoal: {payload.goal or 'Improve overall quality'}\nContext: {payload.analysis}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to refactor")
        return {
            "refactoredCode": parsed.get("refactoredCode", payload.code),
            "explanation": parsed.get("explanation", "Refactoring applied."),
            "improvements": parsed.get("improvements", [])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Smart refactor failed: {str(e)}")

# ── NEW: Advanced Test Generator ──────────────────────────────────────────────


@router.post("/api/generate-cicd", response_model=CICDOutput)
async def generate_cicd(payload: CICDInput):
    try:
        payload_ai = AIPayload(system_prompt=f'''You are a DevOps expert. Generate a complete, production-ready {payload.platform} CI/CD pipeline.
Include: caching, environment variables, proper triggers, and all requested steps.
Return ONLY valid JSON:
{{
  "yaml": "complete YAML pipeline configuration",
  "explanation": "what each stage does",
  "platform": "{payload.platform}"
}}''', user_prompt="Generate {} pipeline for {} stack.\nRequired steps: {}".format(payload.platform, payload.stack, ", ".join(payload.steps) if payload.steps else "Standard steps"), model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="generator")
        content = res.content if res.success else ""
        parsed = json.loads(content) if content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to generate CI/CD")
        return {
            "yaml": parsed.get("yaml", "# Failed to generate pipeline"),
            "explanation": parsed.get("explanation", ""),
            "platform": payload.platform
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CI/CD generation failed: {str(e)}")

# ── NEW: File Upload Analyzer ─────────────────────────────────────────────────


@router.post("/api/apply-issue-fix", response_model=ApplyFixOutput)
async def apply_issue_fix(input_data: ApplyFixInput):
    try:
        system_prompt = PromptBuilder.build_bug_fix_prompt()

        payload_ai = AIPayload(
            system_prompt=system_prompt,
            user_prompt=input_data.code,
            model="llama-3.3-70b-versatile",
            json_mode=True
        )

        res = await orchestrator.execute(
            payload_ai,
            feature="generator"
        )

        if not res.success:
            raise HTTPException(
                status_code=500,
                detail=res.error
            )

        parsed = json.loads(res.content)

        if parsed is None:
            raise HTTPException(
                status_code=500,
                detail="Failed to apply fix"
            )

        return parsed

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

# ── WebSocket: Live Analysis Progress ────────────────────────────────────────

