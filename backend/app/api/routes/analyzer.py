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
import os

router = APIRouter()

@router.post("/api/analyze-file")
async def analyze_file(
    file: UploadFile = File(...),
    analysis_types: str = Form(default="quality,security,complexity")
):
    try:
        content_bytes = await file.read()
        code = content_bytes.decode("utf-8", errors="replace")
        filename = file.filename or "unknown"

        # Detect language from extension
        ext_map = {
            ".ts": "typescript", ".tsx": "typescript", ".js": "javascript",
            ".jsx": "javascript", ".py": "python", ".go": "go", ".rs": "rust",
            ".java": "java", ".cs": "csharp", ".rb": "ruby", ".php": "php",
            ".cpp": "cpp", ".c": "c", ".swift": "swift", ".kt": "kotlin"
        }
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        language = ext_map.get(ext, "unknown")

        types = analysis_types.split(",")
        results = {}

        if "quality" in types:
            q_payload = AIPayload(
                system_prompt='Audit code quality. Return JSON: {"score": 0-100, "issues": [{"title": "...", "detail": "...", "severity": "High|Medium|Low"}]}',
                user_prompt=f"Language: {language}\nFile: {filename}\n\n{code[:8000]}",
                model="llama-3.1-8b-instant",
                json_mode=True
            )
            q_res = await orchestrator.execute(q_payload, feature="analyzer")
            results["quality"] = json.loads(q_res.content) if q_res.success and q_res.content else {"score": 0, "issues": []}

        if "security" in types:
            s_payload = AIPayload(
                system_prompt='Security scan. Return JSON: {"vulnerabilities": [{"title": "...", "detail": "...", "severity": "Critical|High|Medium|Low", "cwe": "...", "recommendation": "..."}], "riskScore": 0-100}',
                user_prompt=f"Language: {language}\nFile: {filename}\n\n{code[:8000]}",
                model="llama-3.1-8b-instant",
                json_mode=True
            )
            s_res = await orchestrator.execute(s_payload, feature="analyzer")
            results["security"] = json.loads(s_res.content) if s_res.success and s_res.content else {"vulnerabilities": [], "riskScore": 0}

        if "complexity" in types:
            c_payload = AIPayload(
                system_prompt='Complexity analysis. Return JSON: {"timeComplexity": "O(?)", "spaceComplexity": "O(?)", "explanation": "..."}',
                user_prompt=f"Language: {language}\n\n{code[:4000]}",
                model="llama-3.1-8b-instant",
                json_mode=True
            )
            c_res = await orchestrator.execute(c_payload, feature="analyzer")
            results["complexity"] = json.loads(c_res.content) if c_res.success and c_res.content else {"timeComplexity": "O(?)", "spaceComplexity": "O(?)", "explanation": ""}

        return {
            "filename": filename,
            "language": language,
            "linesOfCode": len(code.splitlines()),
            "sizeKB": round(len(content_bytes) / 1024, 2),
            **results
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File analysis failed: {str(e)}")

# ── Phase 15: Enterprise Analysis Endpoints ─────────────────────────────────────


@router.websocket("/ws/analysis")
async def websocket_analysis(websocket: WebSocket):
    await websocket.accept()
    try:
        data = await websocket.receive_json()
        code = data.get("code", "")
        
        if not code:
            await websocket.send_json({"type": "error", "message": "No code provided"})
            return

        stages = [
            {"stage": "parsing", "message": "Parsing code structure..."},
            {"stage": "quality", "message": "Running quality audit..."},
            {"stage": "security", "message": "Scanning for vulnerabilities..."},
            {"stage": "complexity", "message": "Calculating complexity..."},
            {"stage": "ai", "message": "Generating AI insights..."},
        ]

        for stage_info in stages:
            await websocket.send_json({
                "type": "progress", 
                "stage": stage_info["stage"], 
                "percent": 20 * (stages.index(stage_info) + 1),
                "message": stage_info["message"]
            })
            
            try:
                if stage_info["stage"] == "parsing":
                    results["parsed"] = True
                    await asyncio.sleep(0.5)

                elif stage_info["stage"] == "quality":
                    q_payload = AIPayload(
                        system_prompt='Code quality audit. Return JSON: {"score": 0-100, "issues": [{"title": "...", "detail": "...", "severity": "High|Medium|Low"}]}',
                        user_prompt=code[:6000],
                        model="llama-3.1-8b-instant",
                        json_mode=True
                    )
                    res = await orchestrator.execute(q_payload, feature="analyzer")
                    parsed = json.loads(res.content) if res.success and res.content else None
                    results["quality"] = parsed or {"score": 0, "issues": []}

                elif stage_info["stage"] == "security":
                    s_payload = AIPayload(
                        system_prompt='Security scan. Return JSON: {"vulnerabilities": [{"title": "...", "detail": "...", "severity": "Critical|High|Medium|Low", "cwe": "...", "recommendation": "..."}], "riskScore": 0-100}',
                        user_prompt=code[:6000],
                        model="llama-3.1-8b-instant",
                        json_mode=True
                    )
                    res = await orchestrator.execute(s_payload, feature="analyzer")
                    parsed = json.loads(res.content) if res.success and res.content else None
                    results["security"] = parsed or {"vulnerabilities": [], "riskScore": 0}

                elif stage_info["stage"] == "complexity":
                    c_payload = AIPayload(
                        system_prompt='Complexity. Return JSON: {"timeComplexity": "O(?)", "spaceComplexity": "O(?)", "explanation": "..."}',
                        user_prompt=code[:4000],
                        model="llama-3.1-8b-instant",
                        json_mode=True
                    )
                    res = await orchestrator.execute(c_payload, feature="analyzer")
                    parsed = json.loads(res.content) if res.success and res.content else None
                    results["complexity"] = parsed or {"timeComplexity": "O(?)", "spaceComplexity": "O(?)", "explanation": ""}

            except Exception as e:
                await websocket.send_json({"type": "stage_error", "stage": stage_info["stage"], "error": str(e)})

        await websocket.send_json({
            "type": "complete",
            "percent": 100,
            "message": "Analysis complete",
            "results": results
        })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000, reload=False)

# ── Existing Endpoints (preserved) ────────────────────────────────────────────


@router.post("/api/analyze-code-quality", response_model=CodeQualityOutput)
async def analyze_code_quality(payload: CodeInput):
    try:
        payload = AIPayload(
            system_prompt='Perform a rigorous code quality audit. Be objective and architectural. Respond ONLY with a valid JSON object: {"score": 0-100, "issues": [{"title": "string", "detail": "string", "severity": "High" | "Medium" | "Low"}]}',
            user_prompt=f"Audit this code:\n\n{payload.code}",
            model="llama-3.1-8b-instant",
            json_mode=True
        )
        res = await orchestrator.execute(payload, feature="analyzer")
        parsed = json.loads(res.content) if res.success and res.content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return parsed
    except HTTPException:
        raise
    except Exception as e:
        return {"score": 0, "issues": [{"title": "Analysis Error", "detail": str(e), "severity": "High"}]}


@router.post("/api/analyze-complexity", response_model=ComplexityOutput)
async def analyze_complexity(payload: CodeInput):
    try:
        payload = AIPayload(
            system_prompt='Estimate Big O complexity. Respond ONLY with JSON: {"timeComplexity": "O(n)", "spaceComplexity": "O(1)", "explanation": "..."}',
            user_prompt=f"Analyze complexity:\n{payload.code}",
            model="llama-3.1-8b-instant",
            json_mode=True
        )
        res = await orchestrator.execute(payload, feature="analyzer")
        parsed = json.loads(res.content) if res.success and res.content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "timeComplexity": parsed.get("timeComplexity", "O(?)"),
            "spaceComplexity": parsed.get("spaceComplexity", "O(?)"),
            "explanation": parsed.get("explanation", "No analysis available.")
        }
    except HTTPException:
        raise
    except Exception:
        return {"timeComplexity": "Unknown", "spaceComplexity": "Unknown", "explanation": "Error analyzing complexity."}


@router.post("/api/security-analysis", response_model=SecurityAnalysisOutput)
async def security_analysis(payload: CodeInput):
    try:
        payload = AIPayload(
            system_prompt='Scan code for security flaws (OWASP Top 10, CWE). Respond ONLY with JSON: {"vulnerabilities": [{"title": "string", "detail": "string", "severity": "Critical"|"High"|"Medium"|"Low", "cwe": "string", "recommendation": "string"}], "riskScore": 0-100}',
            user_prompt=f"Security audit:\n{payload.code}",
            model="llama-3.1-8b-instant",
            json_mode=True
        )
        res = await orchestrator.execute(payload, feature="analyzer")
        parsed = json.loads(res.content) if res.success and res.content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"vulnerabilities": parsed.get("vulnerabilities", []), "riskScore": parsed.get("riskScore", 0)}
    except HTTPException:
        raise
    except Exception:
        return {"vulnerabilities": [], "riskScore": 0}


@router.post("/api/analyze", response_model=AnalyzeOutput)
async def analyze_custom(payload: CodeInput):
    try:
        payload_ai = AIPayload(
            system_prompt="You are a helpful, expert code analysis assistant. Provide detailed, actionable insights.",
            user_prompt=payload.code,
            model="llama-3.1-8b-instant"
        )
        res = await orchestrator.execute(payload_ai, feature="analyzer")
        return {"result": res.content if res.success else "Failed to analyze code."}
    except HTTPException:
        raise
    except Exception:
        return {"result": "Failed to analyze code."}

# ── NEW: Generate Project ─────────────────────────────────────────────────────

@router.post("/api/score-quality", response_model=QualityOutput)
async def score_quality(payload: CodeInput):
    try:
        req_payload = AIPayload(
            system_prompt='''You are a code quality expert. Score code across multiple dimensions.
Return ONLY valid JSON:
{
  "overall": 0-100,
  "grade": "A+|A|B|C|D|F",
  "dimensions": [
    {"name": "Maintainability", "score": 0-100, "description": "..."},
    {"name": "Reliability", "score": 0-100, "description": "..."},
    {"name": "Security", "score": 0-100, "description": "..."},
    {"name": "Performance", "score": 0-100, "description": "..."},
    {"name": "Readability", "score": 0-100, "description": "..."},
    {"name": "Testability", "score": 0-100, "description": "..."}
  ],
  "summary": "overall assessment",
  "topIssues": ["issue1", "issue2", "issue3"]
}''',
            user_prompt=f"Score this code:\n\n{payload.code}",
            model="llama-3.1-8b-instant",
            json_mode=True
        )
        res = await orchestrator.execute(req_payload, feature="analyzer")
        parsed = json.loads(res.content) if res.success and res.content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to score quality")
        return {
            "overall": parsed.get("overall", 0),
            "grade": parsed.get("grade", "F"),
            "dimensions": parsed.get("dimensions", []),
            "summary": parsed.get("summary", ""),
            "topIssues": parsed.get("topIssues", [])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quality scoring failed: {str(e)}")

# ── NEW: Performance Profiler ─────────────────────────────────────────────────

@router.post("/api/profile-performance", response_model=ProfilerOutput)
async def profile_performance(payload: CodeInput):
    try:
        req_payload = AIPayload(
            system_prompt='''You are a performance engineering expert.
Identify performance bottlenecks, inefficiencies, and optimization opportunities.
Return ONLY valid JSON:
{
  "bottlenecks": [
    {"name": "bottleneck name", "severity": "critical|high|medium|low", "location": "where in code", "impact": "description", "fix": "how to fix"}
  ],
  "suggestions": ["optimization suggestion 1", "suggestion 2"],
  "estimatedImprovement": "e.g. 40% faster",
  "complexity": "O(n) or O(n^2) etc"
}''',
            user_prompt=f"Profile performance of:\n\n{payload.code}",
            model="llama-3.1-8b-instant",
            json_mode=True
        )
        res = await orchestrator.execute(req_payload, feature="analyzer")
        parsed = json.loads(res.content) if res.success and res.content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to profile")
        return {
            "bottlenecks": parsed.get("bottlenecks", []),
            "suggestions": parsed.get("suggestions", []),
            "estimatedImprovement": parsed.get("estimatedImprovement", "Unknown"),
            "complexity": parsed.get("complexity", "O(?)")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Profiling failed: {str(e)}")

# ── NEW: GitHub Repo Analyzer ─────────────────────────────────────────────────

@router.post("/api/analyze-github", response_model=RepoAnalysisOutput)
async def analyze_github(payload: GithubAnalyzeInput):
    try:
        # Parse GitHub URL
        url = payload.repoUrl.strip().rstrip("/")
        # Support: https://github.com/owner/repo or github.com/owner/repo
        url = url.replace("https://", "").replace("http://", "")
        if url.startswith("github.com/"):
            url = url[len("github.com/"):]
        elif url.startswith("gitlab.com/"):
            # GitLab fallback — just analyze URL
            parts = url[len("gitlab.com/"):].split("/")
            owner, repo = parts[0], parts[1] if len(parts) > 1 else "unknown"
        
        parts = url.split("/")
        if len(parts) < 2:
            raise HTTPException(status_code=400, detail="Invalid repository URL. Expected: https://github.com/owner/repo")
        owner, repo = parts[0], parts[1].replace(".git", "")

        # Fetch repo info via GitHub API
        headers = {"Accept": "application/vnd.github.v3+json"}
        github_token = os.environ.get("GITHUB_TOKEN")
        if github_token:
            headers["Authorization"] = f"Bearer {github_token}"

        async with httpx.AsyncClient(timeout=15) as client_http:
            # Get repo metadata
            repo_resp = await client_http.get(
                f"https://api.github.com/repos/{owner}/{repo}",
                headers=headers
            )
            if repo_resp.status_code != 200:
                raise HTTPException(status_code=404, detail=f"Repository not found: {owner}/{repo}")
            repo_data = repo_resp.json()

            # Get file tree
            tree_resp = await client_http.get(
                f"https://api.github.com/repos/{owner}/{repo}/git/trees/{payload.branch}?recursive=1",
                headers=headers
            )
            tree_data = tree_resp.json() if tree_resp.status_code == 200 else {"tree": []}

        # Get a sample of files for analysis
        code_extensions = {".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".rs", ".java", ".cs"}
        source_files = [
            f for f in tree_data.get("tree", [])
            if f.get("type") == "blob" and any(f.get("path", "").endswith(ext) for ext in code_extensions)
        ][:payload.maxFiles]

        # Build analysis context
        repo_context = f"""
Repository: {repo_data.get('full_name', f'{owner}/{repo}')}
Language: {repo_data.get('language', 'Unknown')}
Stars: {repo_data.get('stargazers_count', 0)}
Description: {repo_data.get('description', 'No description')}
Open Issues: {repo_data.get('open_issues_count', 0)}
Last Updated: {repo_data.get('updated_at', 'Unknown')}
File Count: {len(source_files)} source files analyzed (of {len(tree_data.get('tree', []))} total)
File Paths: {[f['path'] for f in source_files[:20]]}
"""

        # AI analysis for Repo
        repo_payload_ai = AIPayload(system_prompt='''You are an expert repository analyst. 
Analyze the repository context and structure. Return ONLY valid JSON matching this schema:
{
  "analysis": "overall repo analysis",
  "issues": [{"id": "1", "type": "Architecture", "description": "...", "severity": "high", "line": 0, "file": ""}],
  "securityVulnerabilities": [{"id": "1", "title": "...", "description": "...", "severity": "critical", "remediation": "...", "line": 0, "file": ""}],
  "score": 85,
  "architectureSummary": "...",
  "recommendations": ["...", "..."]
}''', user_prompt=f"Analyze this repository context:\\n\\n{repo_context}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(repo_payload_ai, feature="analyzer")
        ai_content = res.content if res.success else ""
        parsed = json.loads(ai_content) if ai_content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse repo analysis")
            
        return {
            "repoName": repo_data.get('full_name', f'{owner}/{repo}'),
            "language": repo_data.get('language', 'Unknown'),
            "fileCount": len(tree_data.get('tree', [])),
            "analysis": parsed.get("analysis", "Analysis complete."),
            "issues": parsed.get("issues", []),
            "securityVulnerabilities": parsed.get("securityVulnerabilities", []),
            "score": parsed.get("score", 85),
            "architectureSummary": parsed.get("architectureSummary", "Standard architecture"),
            "recommendations": parsed.get("recommendations", [])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Repository analysis failed: {str(e)}")

# -- NEW: Duplicate Detector ---------------------------------------------------

@router.post("/api/detect-duplicates", response_model=DuplicateOutput)
async def detect_duplicates(payload: CodeInput):
    try:
        payload_ai = AIPayload(system_prompt='''You are a code quality expert specializing in DRY principles.
Identify duplicate code blocks, similar patterns, and code that could be extracted.
Return ONLY valid JSON:
{
  "duplicates": [
    {
      "description": "what is duplicated",
      "lines": "approximate line range or pattern",
      "similarity": 80,
      "refactorSuggestion": "how to refactor this"
    }
  ],
  "duplicationPercentage": 5,
  "summary": "overall duplication assessment"
}''', user_prompt=f"Find duplicate code in:\\n\\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
        res = await orchestrator.execute(payload_ai, feature="analyzer")
        ai_content = res.content if res.success else ""
        parsed = json.loads(ai_content) if ai_content else None
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to detect duplicates")
        return {
            "duplicates": parsed.get("duplicates", []),
            "duplicationPercentage": parsed.get("duplicationPercentage", 0),
            "summary": parsed.get("summary", "")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Duplicate detection failed: {str(e)}")

# ── NEW: CI/CD Generator ──────────────────────────────────────────────────────

@router.post("/api/v2/analyze", response_model=EnterpriseReport)
async def enterprise_analyze(input_data: CodeInput):
    try:
        payload = AIPayload(
            system_prompt=PromptBuilder.build_enterprise_analyzer(),
            user_prompt=input_data.code,
            model="llama-3.1-8b-instant",
            json_mode=True
        )

        res = await orchestrator.execute(
            payload,
            feature="analyzer"
        )

        if not res.success:
            raise HTTPException(
                status_code=500,
                detail=res.error
            )

        try:
            parsed = json.loads(res.content)
        except Exception:
            parsed = {}

        if not isinstance(parsed, dict):
            parsed = {}

        metrics = parsed.get("metrics", {})
        if not isinstance(metrics, dict):
            metrics = {}

        health = parsed.get("healthDashboard", {})
        if not isinstance(health, dict):
            health = {}

        def safe_metric(key):
            val = metrics.get(key, {})
            if not isinstance(val, dict): val = {}
            return {
                "before": str(val.get("before", "N/A")),
                "after": str(val.get("after", "N/A"))
            }

        safe_issues = []
        for issue in parsed.get("issues", []) if isinstance(parsed.get("issues"), list) else []:
            if not isinstance(issue, dict): continue
            safe_issues.append({
                "id": str(issue.get("id", "unknown")),
                "file": str(issue.get("file", "unknown")),
                "line": int(issue.get("line", 0)) if str(issue.get("line", 0)).isdigit() else 0,
                "column": int(issue.get("column", 0)) if str(issue.get("column", 0)).isdigit() else 0,
                "function": str(issue.get("function", "unknown")),
                "snippet": str(issue.get("snippet", "")),
                "highlight": str(issue.get("highlight", "")),
                "category": str(issue.get("category", "unknown")),
                "severity": str(issue.get("severity", "Low")),
                "confidence": int(issue.get("confidence", 0)) if str(issue.get("confidence", 0)).isdigit() else 0,
                "ruleId": str(issue.get("ruleId", "unknown")),
                "explanation": issue.get("explanation", {}) if isinstance(issue.get("explanation"), dict) else {},
                "suggestedFix": str(issue.get("suggestedFix")) if issue.get("suggestedFix") is not None else None
            })

        return {
            "issues": safe_issues,
            "metrics": {
                "complexity": safe_metric("complexity"),
                "maintainability": safe_metric("maintainability"),
                "technicalDebt": safe_metric("technicalDebt"),
                "security": safe_metric("security"),
                "performance": safe_metric("performance"),
                "memory": safe_metric("memory")
            },
            "healthDashboard": {
                "overallGrade": str(health.get("overallGrade", "N/A")),
                "architectureScore": int(health.get("architectureScore", 0)) if str(health.get("architectureScore", 0)).isdigit() else 0,
                "securityScore": int(health.get("securityScore", 0)) if str(health.get("securityScore", 0)).isdigit() else 0,
                "performanceScore": int(health.get("performanceScore", 0)) if str(health.get("performanceScore", 0)).isdigit() else 0,
                "maintainabilityScore": int(health.get("maintainabilityScore", 0)) if str(health.get("maintainabilityScore", 0)).isdigit() else 0,
                "testingScore": int(health.get("testingScore", 0)) if str(health.get("testingScore", 0)).isdigit() else 0,
                "documentationScore": int(health.get("documentationScore", 0)) if str(health.get("documentationScore", 0)).isdigit() else 0,
                "largestFile": str(health.get("largestFile", "N/A")),
                "slowestFunction": str(health.get("slowestFunction", "N/A")),
                "mostComplexFile": str(health.get("mostComplexFile", "N/A")),
                "mostVulnerableFile": str(health.get("mostVulnerableFile", "N/A")),
                "mostDuplicatedFile": str(health.get("mostDuplicatedFile", "N/A")),
                "dependencyRisk": str(health.get("dependencyRisk", "Unknown"))
            },
            "topPriorities": [str(x) for x in parsed.get("topPriorities", [])] if isinstance(parsed.get("topPriorities"), list) else [],
            "quickWins": [str(x) for x in parsed.get("quickWins", [])] if isinstance(parsed.get("quickWins"), list) else [],
            "longTermImprovements": [str(x) for x in parsed.get("longTermImprovements", [])] if isinstance(parsed.get("longTermImprovements"), list) else [],
            "estimatedRefactoringHours": float(parsed.get("estimatedRefactoringHours", 0.0)) if isinstance(parsed.get("estimatedRefactoringHours"), (int, float, str)) and str(parsed.get("estimatedRefactoringHours", "0")).replace(".", "", 1).isdigit() else 0.0,
            "estimatedRisk": str(parsed.get("estimatedRisk", "Unknown"))
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

class ApplyFixInput(BaseModel):
    code: str
    issueId: str
    suggestedFix: str
    snippet: str
    line: int

class ApplyFixOutput(BaseModel):
    success: bool
    fixedCode: str
    explanation: str
