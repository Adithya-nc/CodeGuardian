import re

with open("backend/app/api/routes/analyzer.py", "r", encoding="utf-8") as f:
    content = f.read()

# Replace everything from "# AI analysis" to the end of analyze_github with our correct code
match = re.search(r'# AI analysis[\s\S]*?Duplicate detection failed: [^"]*"\)\n', content)
if match:
    old_logic = match.group(0)
    
    new_analyze_github = """# AI analysis for Repo
        repo_payload_ai = AIPayload(system_prompt='''You are an expert repository analyst. 
Analyze the repository context and structure. Return ONLY valid JSON matching this schema:
{
  "analysis": "overall repo analysis",
  "issues": [{"id": "1", "type": "Architecture", "description": "...", "severity": "high", "line": 0, "file": ""}],
  "securityVulnerabilities": [{"id": "1", "title": "...", "description": "...", "severity": "critical", "remediation": "...", "line": 0, "file": ""}],
  "score": 85,
  "architectureSummary": "...",
  "recommendations": ["...", "..."]
}''', user_prompt=f"Analyze this repository context:\n\n{repo_context}", model='llama-3.1-8b-instant', json_mode=True)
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
}''', user_prompt=f"Find duplicate code in:\n\n{payload.code}", model='llama-3.1-8b-instant', json_mode=True)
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
"""
    content = content.replace(old_logic, new_analyze_github)
    with open("backend/app/api/routes/analyzer.py", "w", encoding="utf-8") as f:
        f.write(content)
    print("analyzer.py patched using regex!")
else:
    print("Could not match the old logic regex.")
