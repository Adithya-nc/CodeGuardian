import re

with open('app/api/routes/endpoints.py', 'r', encoding='utf-8') as f:
    code = f.read()

def replace_func(func_name, new_body):
    global code
    pattern = r'(async def ' + func_name + r'\([^)]*\):.*?)(?=\n@|\Z)'
    code = re.sub(pattern, new_body, code, flags=re.DOTALL)

# Refactor code_chat
replace_func('code_chat', '''async def code_chat(payload: ChatInput):
    try:
        messages = [{"role": "system", "content": "You are CodeGuardian, an elite AI code architect."}]
        for msg in (payload.history or []):
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})
        messages.append({
            "role": "user",
            "content": f"Code:\\n```\\n{payload.code}\\n```\\n\\nContext: {payload.context}\\n\\nQuestion: {payload.question}"
        })
        req = AIPayload(
            system_prompt="You are CodeGuardian, an elite AI code architect.",
            user_prompt="",
            messages=messages,
            model="llama-3.3-70b-versatile"
        )
        res = await orchestrator.execute(req)
        return {"response": res.content or "I could not generate a response."}
    except Exception as e:
        return {"response": f"Error: {str(e)}"}
''')

# Refactor generate_code_explanations
replace_func('generate_code_explanations', '''async def generate_code_explanations(payload: ExplanationInput):
    try:
        req = AIPayload(
            system_prompt=PromptBuilder.build_explanation(),
            user_prompt=f"Code:\\n{payload.code}\\n\\nFindings:\\n{payload.analysis}",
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
''')

# Refactor analyze_security
replace_func('analyze_security', '''async def analyze_security(payload: CodeInput):
    try:
        req = AIPayload(
            system_prompt=PromptBuilder.build_security_audit(),
            user_prompt=f"Audit this code:\\n{payload.code}",
            model="llama-3.3-70b-versatile",
            json_mode=True
        )
        res = await orchestrator.execute(req)
        if not res.success:
            raise HTTPException(status_code=500, detail=res.error)
        parsed = json.loads(res.content)
        return parsed
    except Exception as e:
        return {"vulnerabilities": [{"title": "Error", "detail": str(e), "severity": "High", "cwe": "Unknown", "recommendation": ""}], "riskScore": 100}
''')

# Refactor generate_perfect_code (partial rewrite)
replace_func('generate_perfect_code', '''async def generate_perfect_code(payload: CodeInput):
    try:
        if not payload.code or not payload.code.strip():
            return {"success": False, "explanation": "Code is empty.", "perfectCode": ""}
        
        req = AIPayload(
            system_prompt=PromptBuilder.build_perfect_code(payload.optimization_mode, payload.preserve_style),
            user_prompt=f"Code to perfect:\\n{payload.code}",
            model="llama-3.3-70b-versatile",
            json_mode=True,
            temperature=0.2
        )
        res = await orchestrator.execute(req)
        if not res.success:
            return {"success": False, "explanation": f"Generation failed: {res.error}", "perfectCode": payload.code}
            
        parsed = json.loads(res.content)
        if not parsed.get("perfectCode"):
            parsed["perfectCode"] = payload.code # Fallback
            parsed["success"] = False
            
        return parsed
    except Exception as e:
        return {"success": False, "explanation": f"Error: {str(e)}", "perfectCode": getattr(payload, 'code', '')}
''')

# Refactor analyze_enterprise
replace_func('analyze_enterprise', '''async def analyze_enterprise(payload: CodeInput):
    try:
        req = AIPayload(
            system_prompt=PromptBuilder.build_enterprise_analyzer(),
            user_prompt=f"Analyze this file:\\n{payload.code}",
            model="llama-3.3-70b-versatile",
            json_mode=True
        )
        res = await orchestrator.execute(req)
        if not res.success:
            raise HTTPException(status_code=500, detail=res.error)
        parsed = json.loads(res.content)
        return parsed
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Enterprise analysis failed: {str(e)}")
''')


with open('app/api/routes/endpoints.py', 'w', encoding='utf-8') as f:
    f.write(code)
print('Refactored major endpoints')
