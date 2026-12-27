from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.review import LocalChecks


# ── Pydantic Schemas ───────────────────────────────────────────────────────────
class CodeInput(BaseModel):
    findings: list[str] = []
    code: str
    language: Optional[str] = "auto"
    optimization_mode: Optional[str] = "improve"
    preserve_style: Optional[bool] = False
    excluded_fixes: Optional[List[str]] = []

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
    history: Optional[List[Dict[str, str]]] = []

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
    readme: Optional[str] = ""

class ErrorDetail(BaseModel):
    line: Optional[int] = 0
    severity: str
    message: str
    explanation: str

class MetricDiff(BaseModel):
    before: str
    after: str

class ProposedFix(BaseModel):
    id: str
    description: str
    type: str
    estimatedBenefit: str

class PerfectCodeOutput(BaseModel):
    localChecks: LocalChecks | None = None
    success: bool
    language: str
    errors: List[ErrorDetail]
    warnings: List[str]
    fixes: List[str]
    proposedFixes: List[ProposedFix] = []
    complexity: MetricDiff
    performance: MetricDiff
    security: MetricDiff
    qualityScore: int
    confidenceScore: int = 0
    selectedMode: str = ""
    explanation: str
    perfectCode: str
    reason: str = ""
    stage: str = ""

class TestsOutput(BaseModel):
    tests: str
    framework: Optional[str] = "jest"

class WalkthroughOutput(BaseModel):
    walkthrough: str

class RefactorInput(BaseModel):
    code: str
    analysis: str
    goal: Optional[str] = ""

class RefactorOutput(BaseModel):
    refactoredCode: str
    explanation: str
    improvements: Optional[List[str]] = []

class Vulnerability(BaseModel):
    title: str
    detail: str
    severity: str
    cwe: str
    recommendation: Optional[str] = ""

class SecurityAnalysisOutput(BaseModel):
    vulnerabilities: List[Vulnerability]
    riskScore: int = Field(ge=0, le=100)

class AnalyzeOutput(BaseModel):
    result: str

# ── Phase 15: Enterprise Analyzer Engine Schemas ────────────────────────────────
class EnterpriseIssue(BaseModel):
    id: str
    file: str
    line: int
    column: int
    function: str
    snippet: str
    highlight: str
    category: str
    severity: str
    confidence: int
    ruleId: str
    explanation: Dict[str, str]
    suggestedFix: Optional[str] = None

class MetricBeforeAfter(BaseModel):
    before: str
    after: str

class EnterpriseMetrics(BaseModel):
    complexity: MetricBeforeAfter
    maintainability: MetricBeforeAfter
    technicalDebt: MetricBeforeAfter
    security: MetricBeforeAfter
    performance: MetricBeforeAfter
    memory: MetricBeforeAfter

class RepositoryHealth(BaseModel):
    overallGrade: str
    architectureScore: int
    securityScore: int
    performanceScore: int
    maintainabilityScore: int
    testingScore: int
    documentationScore: int
    largestFile: str
    slowestFunction: str
    mostComplexFile: str
    mostVulnerableFile: str
    mostDuplicatedFile: str
    dependencyRisk: str

class EnterpriseReport(BaseModel):
    issues: List[EnterpriseIssue]
    metrics: EnterpriseMetrics
    healthDashboard: RepositoryHealth
    topPriorities: List[str]
    quickWins: List[str]
    longTermImprovements: List[str]
    estimatedRefactoringHours: float
    estimatedRisk: str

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

# ── NEW: Code Generator ────────────────────────────────────────────────────────
class GenerateProjectInput(BaseModel):
    description: str
    stack: str  # e.g. "nodejs-express", "python-fastapi", "nextjs", "go-gin"
    features: Optional[List[str]] = []  # e.g. ["auth", "crud", "docker", "tests"]

class GeneratedFile(BaseModel):
    filename: str
    content: str
    language: str

class GenerateProjectOutput(BaseModel):
    files: List[GeneratedFile]
    summary: str
    setupInstructions: str

# ── NEW: Bug Fix ───────────────────────────────────────────────────────────────
class BugFixInput(BaseModel):
    code: str
    error: str
    language: Optional[str] = "auto"

class BugFixOutput(BaseModel):
    fixedCode: str
    explanation: str
    rootCause: str
    changes: List[str]

# ── NEW: Dependency Scanner ────────────────────────────────────────────────────
class DependencyInput(BaseModel):
    manifest: str  # package.json, requirements.txt, go.mod, pom.xml etc.
    ecosystem: Optional[str] = "npm"

class DependencyRisk(BaseModel):
    name: str
    version: str
    risk: str  # critical, high, medium, low, safe
    reason: str
    recommendation: str
    cve: Optional[str] = ""

class DependencyOutput(BaseModel):
    dependencies: List[DependencyRisk]
    overallRisk: str
    summary: str

# ── NEW: Architecture Diagram ─────────────────────────────────────────────────
class DiagramInput(BaseModel):
    code: str
    diagramType: Optional[str] = "flowchart"  # flowchart, sequence, class, er, architecture

class DiagramOutput(BaseModel):
    mermaid: str
    description: str

# ── NEW: Documentation Generator ─────────────────────────────────────────────
class DocsInput(BaseModel):
    code: str
    docType: Optional[str] = "all"  # jsdoc, readme, openapi, all

class DocsOutput(BaseModel):
    documentedCode: str
    readme: str
    openapi: Optional[str] = ""
    explanation: str

# ── NEW: Quality Scorer ───────────────────────────────────────────────────────
class QualityDimension(BaseModel):
    name: str
    score: int
    description: str

class QualityOutput(BaseModel):
    overall: int
    dimensions: List[QualityDimension]
    grade: str
    summary: str
    topIssues: List[str]

# ── NEW: Performance Profiler ─────────────────────────────────────────────────
class ProfilerOutput(BaseModel):
    bottlenecks: List[Dict[str, Any]]
    suggestions: List[str]
    estimatedImprovement: str
    complexity: str

# ── NEW: GitHub Repo Analyzer ─────────────────────────────────────────────────
class GithubAnalyzeInput(BaseModel):
    repoUrl: str
    branch: Optional[str] = "main"
    maxFiles: Optional[int] = 10

class RepoAnalysisOutput(BaseModel):
    repoName: str
    language: str
    fileCount: int
    analysis: str
    issues: List[Issue]
    securityVulnerabilities: List[Vulnerability]
    score: int
    architectureSummary: str
    recommendations: List[str]

# ── NEW: Duplicate Detection ─────────────────────────────────────────────────
class DuplicateBlock(BaseModel):
    description: str
    lines: str
    similarity: int
    refactorSuggestion: str

class DuplicateOutput(BaseModel):
    duplicates: List[DuplicateBlock]
    duplicationPercentage: int
    summary: str

# ── NEW: CICD Generator ──────────────────────────────────────────────────────
class CICDInput(BaseModel):
    stack: str
    platform: Optional[str] = "github-actions"  # github-actions, gitlab-ci, jenkins
    steps: Optional[List[str]] = ["install", "test", "build", "deploy"]

class CICDOutput(BaseModel):
    yaml: str
    explanation: str
    platform: str

