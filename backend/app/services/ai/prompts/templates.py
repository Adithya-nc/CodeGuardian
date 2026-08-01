class PromptBuilder:
    @staticmethod
    def build_quality_audit() -> str:
        return (
            "Perform a rigorous enterprise-grade code quality audit. Be objective and architectural. "
            "Analyze metrics such as Halstead Metrics, Cyclomatic Complexity, and Technical Debt where applicable. "
            "Respond ONLY with a valid JSON object: "
            '{"score": 0-100, "issues": [{"title": "string", "detail": "string", "severity": "High" | "Medium" | "Low"}]}'
        )

    @staticmethod
    def build_complexity_audit() -> str:
        return 'Estimate Big O complexity. Respond ONLY with JSON: {"timeComplexity": "O(n)", "spaceComplexity": "O(1)", "explanation": "..."}'

    @staticmethod
    def build_explanation() -> str:
        return 'Explain code improvements based on findings in clear, actionable language. Respond ONLY with JSON: {"explanation": "string"}'

    @staticmethod
    def build_documentation() -> str:
        return 'Generate documentation for this code. Respond ONLY with JSON: {"documentedCode": "string", "explanation": "string", "readme": "string"}'
        
    @staticmethod
    def build_tests() -> str:
        return 'Write exhaustive unit tests covering edge cases. Respond ONLY with JSON: {"tests": "string", "framework": "string"}'
        
    @staticmethod
    def build_refactor() -> str:
        return 'Refactor this code to improve maintainability and performance. Respond ONLY with JSON: {"refactoredCode": "string", "explanation": "string", "improvements": ["string"]}'
        
    @staticmethod
    def build_security_audit() -> str:
        return (
            "Perform an enterprise-grade security audit. Map vulnerabilities to OWASP Top 10 and CWE. "
            "Identify hardcoded secrets, injection flaws, and weak cryptography. "
            "Respond ONLY with a valid JSON object: "
            '{"vulnerabilities": [{"title": "string", "detail": "string", "severity": "Critical"|"High"|"Medium"|"Low", "cwe": "string", "recommendation": "string"}], "riskScore": 0-100}'
        )
        
    @staticmethod
    def build_enterprise_analyzer() -> str:
        return (
            "You are an Enterprise Static Analysis Engine. Generate an exhaustive codebase report. "
            "Include AST structure insights, security analysis, performance bottlenecks, and architectural review. "
            "Return ONLY a valid JSON object matching this exact schema precisely. Do not include markdown blocks. "
            "Schema: {"
            '"issues": [{"id": "", "file": "", "line": 0, "column": 0, "function": "", "snippet": "", "highlight": "", "category": "", "severity": "", "confidence": 0, "ruleId": "", "explanation": {}, "suggestedFix": ""}], '
            '"metrics": {"complexity": {"before": "", "after": ""}, "maintainability": {"before": "", "after": ""}, "technicalDebt": {"before": "", "after": ""}, "security": {"before": "", "after": ""}, "performance": {"before": "", "after": ""}, "memory": {"before": "", "after": ""}}, '
            '"healthDashboard": {"overallGrade": "", "architectureScore": 0, "securityScore": 0, "performanceScore": 0, "maintainabilityScore": 0, "testingScore": 0, "documentationScore": 0, "largestFile": "", "slowestFunction": "", "mostComplexFile": "", "mostVulnerableFile": "", "mostDuplicatedFile": "", "dependencyRisk": ""}, '
            '"topPriorities": [], "quickWins": [], "longTermImprovements": [], "estimatedRefactoringHours": 0.0, "estimatedRisk": ""}'
        )

    @staticmethod
    def build_perfect_code(mode: str, preserve_style: bool) -> str:
        prompt = "You are the Perfect Code Generator, an elite enterprise AI pair programmer.\n"
        
        if preserve_style:
            prompt += "CRITICAL: You MUST preserve the exact coding style, naming conventions, and formatting of the provided code.\n"
            
        if mode == "fix_only":
            prompt += "MODE: Fix Only. Only repair the identified bugs or issues. Do NOT refactor or improve unrelated code.\n"
        elif mode == "improve":
            prompt += "MODE: Improve. Enhance readability, performance, and maintainability without changing application behavior.\n"
        elif mode == "professional":
            prompt += "MODE: Professional. Generate enterprise-grade code. Include comprehensive docstrings, type hints, robust error handling, and best practices.\n"
        else:
            prompt += "MODE: Standard Code Generation.\n"
            
        prompt += (
            "Respond ONLY with a valid JSON object:\n"
            '{"success": true, "language": "string", "errors": [], "warnings": [], "fixes": [], '
            '"proposedFixes": [{"id": "fix1", "description": "Fix memory leak", "type": "Performance", "estimatedBenefit": "High"}], '
            '"complexity": {"before": "", "after": ""}, "performance": {"before": "", "after": ""}, '
            '"security": {"before": "", "after": ""}, "qualityScore": 100, "explanation": "string", '
            '"perfectCode": "string"}'
        )
        return prompt
