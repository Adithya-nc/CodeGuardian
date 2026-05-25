import os
import re
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from groq import Groq
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
# Also look in project root directory
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

app = FastAPI(title="CodeGuardian Python Backend", version="1.0.0")

def get_groq_client():
    key = os.environ.get("GROQ_API_KEY")
    if not key:
        raise HTTPException(
            status_code=500, 
            detail="GROQ_API_KEY is not configured in the backend environment. Please set it in your environment or a .env file."
        )
    return Groq(api_key=key)

def extract_json(content: str):
    try:
        match = re.search(r"\{[\s\S]*\}", content)
        if match:
            return json.loads(match.group(0))
        return json.loads(content)
    except Exception as e:
        print(f"Error parsing JSON from content: {content}. Error: {e}")
        return None

# Pydantic Schemas
class CodeInput(BaseModel):
    code: str

class Issue(BaseModel):
    title: str
    detail: str
    severity: str

class CodeQualityOutput(BaseModel):
    score: int
    issues: List[Issue]

class ComplexityOutput(BaseModel):
    timeComplexity: str
    spaceComplexity: str
    explanation: str

class ChatInput(BaseModel):
    code: str
    question: str
    context: Optional[str] = ""

class ChatOutput(BaseModel):
    response: str

class ExplanationInput(BaseModel):
    code: str
    analysis: str

class ExplanationOutput(BaseModel):
    explanation: str

class DocumentationOutput(BaseModel):
    documentedCode: str
    explanation: str

class PerfectCodeOutput(BaseModel):
    perfectCode: str
    explanation: str

class TestsOutput(BaseModel):
    tests: str

class WalkthroughOutput(BaseModel):
    walkthrough: str

class RefactorInput(BaseModel):
    code: str
    analysis: str

class RefactorOutput(BaseModel):
    refactoredCode: str
    explanation: str

class Vulnerability(BaseModel):
    title: str
    detail: str
    severity: str
    cwe: str

class SecurityAnalysisOutput(BaseModel):
    vulnerabilities: List[Vulnerability]

class AnalyzeOutput(BaseModel):
    result: str


# Endpoints
@app.post("/api/analyze-code-quality", response_model=CodeQualityOutput)
async def analyze_code_quality(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Perform a rigorous code quality audit. Be objective and architectural. Respond ONLY with a valid JSON object: {\"score\": 0-100 (where 100 is flawless), \"issues\": [{\"title\": \"string\", \"detail\": \"string\", \"severity\": \"High\" | \"Medium\" | \"Low\"}]}"
                },
                {"role": "user", "content": f"Audit this code:\n\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return parsed
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"score": 0, "issues": []}

@app.post("/api/analyze-complexity", response_model=ComplexityOutput)
async def analyze_complexity(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Estimate Big O complexity. Respond ONLY with JSON: {\"timeComplexity\": \"O(n)\", \"spaceComplexity\": \"O(1)\", \"explanation\": \"...\"}"
                },
                {"role": "user", "content": f"Analyze complexity:\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "timeComplexity": parsed.get("timeComplexity", "O(?)"),
            "spaceComplexity": parsed.get("spaceComplexity", "O(?)"),
            "explanation": parsed.get("explanation", "No analysis available.")
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {
            "timeComplexity": "Unknown",
            "spaceComplexity": "Unknown",
            "explanation": "Error analyzing complexity."
        }

@app.post("/api/code-chat", response_model=ChatOutput)
async def code_chat(payload: ChatInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are the CodeGuardian architect. Answer code questions based on context."
                },
                {
                    "role": "user",
                    "content": f"Code:\n{payload.code}\n\nContext:\n{payload.context}\n\nQuestion: {payload.question}"
                }
            ],
            model="llama-3.1-8b-instant",
        )
        response_text = chat_completion.choices[0].message.content or "Guardian could not respond."
        return {"response": response_text}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"response": "Guardian could not respond due to an error."}

@app.post("/api/generate-code-explanations", response_model=ExplanationOutput)
async def generate_code_explanations(payload: ExplanationInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Explain code improvements based on findings. Respond ONLY with JSON: {\"explanation\": \"string\"}"
                },
                {
                    "role": "user",
                    "content": f"Code:\n{payload.code}\n\nFindings:\n{payload.analysis}"
                }
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"explanation": parsed.get("explanation", "No explanation available.")}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"explanation": "Failed to generate explanation."}

@app.post("/api/generate-documentation", response_model=DocumentationOutput)
async def generate_documentation(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Add JSDoc/TSDoc to code. Return JSON: {\"documentedCode\": \"...\", \"explanation\": \"...\"}"
                },
                {"role": "user", "content": f"Document this:\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "documentedCode": parsed.get("documentedCode", payload.code),
            "explanation": parsed.get("explanation", "Documentation applied.")
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"documentedCode": payload.code, "explanation": "Failed to generate docs."}

@app.post("/api/generate-perfect-code", response_model=PerfectCodeOutput)
async def generate_perfect_code(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a Senior Principal Engineer. Rewrite code to its NEAREST TO PERFECT version.\nGUIDELINES:\n- NEAREST BUT NOT 1:1: Optimize for INTENT and architectural elegance.\n- ELITE PATTERNS: Use idiomatic, clean, and performant patterns.\n- SIMPLICITY: Avoid \"complicated\" over-engineering.\nReturn ONLY a JSON object: {\"perfectCode\": \"...\", \"explanation\": \"...\"}"
                },
                {"role": "user", "content": f"Transform to perfection:\n\n{payload.code}"}
            ],
            model="llama-3.3-70b-versatile",
            response_format={"type": "json_object"},
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "perfectCode": parsed.get("perfectCode", payload.code),
            "explanation": parsed.get("explanation", "Refactored for architectural intent.")
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"perfectCode": payload.code, "explanation": "Failed to generate perfection."}

@app.post("/api/generate-tests", response_model=TestsOutput)
async def generate_tests(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Generate Vitest/Jest unit tests. Return JSON: {\"tests\": \"...\"}"
                },
                {"role": "user", "content": f"Generate tests for:\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"tests": parsed.get("tests", "// Failed to generate tests.")}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"tests": "// Error generating tests."}

@app.post("/api/generate-walkthrough", response_model=WalkthroughOutput)
async def generate_walkthrough(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Explain code execution step-by-step. Respond ONLY with JSON: {\"walkthrough\": \"markdown string\"}"
                },
                {"role": "user", "content": f"Explain logic:\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {"walkthrough": parsed.get("walkthrough", "No walkthrough generated.")}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"walkthrough": "Error generating walkthrough."}

@app.post("/api/refactor-code", response_model=RefactorOutput)
async def refactor_code(payload: RefactorInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Refactor code to improve performance and readability. Return JSON: {\"refactoredCode\": \"...\", \"explanation\": \"...\"}"
                },
                {
                    "role": "user",
                    "content": f"Refactor this:\n{payload.code}\n\nFindings:\n{payload.analysis}"
                }
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return {
            "refactoredCode": parsed.get("refactoredCode", payload.code),
            "explanation": parsed.get("explanation", "Refactoring applied.")
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"refactoredCode": payload.code, "explanation": "Failed to refactor."}

@app.post("/api/security-analysis", response_model=SecurityAnalysisOutput)
async def security_analysis(payload: CodeInput):
    try:
        client = get_groq_client()
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Scan code for security flaws (OWASP/CWE). Respond ONLY with JSON: {\"vulnerabilities\": [{\"title\": \"string\", \"detail\": \"string\", \"severity\": \"Critical\" | \"High\" | \"Medium\" | \"Low\", \"cwe\": \"string\"}]}"
                },
                {"role": "user", "content": f"Analyze security:\n{payload.code}"}
            ],
            model="llama-3.1-8b-instant",
        )
        content = chat_completion.choices[0].message.content or ""
        parsed = extract_json(content)
        if parsed is None:
            raise HTTPException(status_code=500, detail="Failed to parse LLM JSON response")
        return parsed
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"vulnerabilities": []}

@app.post("/api/analyze", response_model=AnalyzeOutput)
async def analyze_custom(payload: CodeInput):
    try:
        client = get_groq_client()
        chat = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                { "role": "system", "content": "You are a helpful code analysis assistant." },
                { "role": "user", "content": payload.code }
            ],
        )
        return {"result": chat.choices[0].message.content or ""}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        return {"result": "Failed to analyze code quality."}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
