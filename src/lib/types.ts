import { z } from 'zod';

// ── Base Types ────────────────────────────────────────────────────────────────
export type Issue = {
  title: string;
  detail: string;
  severity: 'High' | 'Medium' | 'Low';
};

export type SecurityVulnerability = {
  title: string;
  detail: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  cwe: string;
  recommendation?: string;
};

export type ComplexityResult = {
  timeComplexity: string;
  spaceComplexity: string;
  explanation: string;
};

export type AnalysisResult = {
  score: number;
  issues: Issue[];
  explanation: string;
  securityVulnerabilities: SecurityVulnerability[];
  complexity?: ComplexityResult;
  walkthrough?: string;
  riskScore?: number;
};

export type RefactorState = {
  status: 'idle' | 'loading' | 'success' | 'error';
  result?: {
    refactoredCode: string;
    explanation: string;
    improvements?: string[];
  };
  error?: string;
};

export type TestGenState = {
  status: 'idle' | 'loading' | 'success' | 'error';
  tests?: string;
  unitTests?: string;
  integrationTests?: string;
  framework?: string;
  coverage?: string;
  error?: string;
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type ErrorDetail = {
  line: number;
  severity: string;
  message: string;
  explanation: string;
};

export type MetricDiff = {
  before: string;
  after: string;
};

export type ProposedFix = {
  id: string;
  description: string;
  type: string;
  estimatedBenefit: string;
};

export type GeneratePerfectCodeOutput = {
  success: boolean;
  language: string;
  errors: ErrorDetail[];
  warnings: string[];
  fixes: string[];
  proposedFixes: ProposedFix[];
  complexity: MetricDiff;
  performance: MetricDiff;
  security: MetricDiff;
  qualityScore: number;
  confidenceScore: number;
  selectedMode: string;
  explanation: string;
  perfectCode: string;
  reason: string;
  stage: string;
};

// ── Phase 15: Enterprise Analysis Types ──────────────────────────────────────
export type EnterpriseIssueExplanation = {
  what: string;
  why: string;
  impact: string;
  exampleAttack: string;
  exampleBug: string;
  recommendedSolution: string;
  alternativeSolution: string;
  tradeOffs: string;
  estimatedImprovement: string;
};

export type EnterpriseIssue = {
  id: string;
  file: string;
  line: number;
  column: number;
  function: string;
  snippet: string;
  highlight: string;
  category: 'Security' | 'Performance' | 'Runtime' | 'Syntax' | 'Logic' | 'Architecture' | 'Code Smell' | 'Maintainability' | 'Complexity' | 'Best Practice';
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
  confidence: number;
  ruleId: string;
  explanation: EnterpriseIssueExplanation;
  suggestedFix?: string;
};

export type MetricBeforeAfter = {
  before: string;
  after: string;
};

export type EnterpriseMetrics = {
  complexity: MetricBeforeAfter;
  maintainability: MetricBeforeAfter;
  technicalDebt: MetricBeforeAfter;
  security: MetricBeforeAfter;
  performance: MetricBeforeAfter;
  memory: MetricBeforeAfter;
};

export type RepositoryHealth = {
  overallGrade: string;
  architectureScore: number;
  securityScore: number;
  performanceScore: number;
  maintainabilityScore: number;
  testingScore: number;
  documentationScore: number;
  largestFile: string;
  slowestFunction: string;
  mostComplexFile: string;
  mostVulnerableFile: string;
  mostDuplicatedFile: string;
  dependencyRisk: string;
};

export type EnterpriseReport = {
  issues: EnterpriseIssue[];
  metrics: EnterpriseMetrics;
  healthDashboard: RepositoryHealth;
  topPriorities: string[];
  quickWins: string[];
  longTermImprovements: string[];
  estimatedRefactoringHours: number;
  estimatedRisk: 'High' | 'Medium' | 'Low';
};

export type ApplyFixInput = {
  code: string;
  issueId: string;
  suggestedFix: string;
  snippet: string;
  line: number;
};

export type ApplyFixOutput = {
  success: boolean;
  fixedCode: string;
  explanation: string;
};

// ── Code Generator Types ──────────────────────────────────────────────────────
export type GeneratedFile = {
  filename: string;
  content: string;
  language: string;
};

export type GenerateProjectOutput = {
  files: GeneratedFile[];
  summary: string;
  setupInstructions: string;
};

export type GenerateProjectInput = {
  description: string;
  stack: string;
  features?: string[];
};

// ── Bug Fix Types ─────────────────────────────────────────────────────────────
export type BugFixOutput = {
  fixedCode: string;
  explanation: string;
  rootCause: string;
  changes: string[];
};

// ── Dependency Scanner Types ──────────────────────────────────────────────────
export type DependencyRisk = {
  name: string;
  version: string;
  risk: 'critical' | 'high' | 'medium' | 'low' | 'safe';
  reason: string;
  recommendation: string;
  cve?: string;
};

export type DependencyOutput = {
  dependencies: DependencyRisk[];
  overallRisk: string;
  summary: string;
};

// ── Architecture Diagram Types ────────────────────────────────────────────────
export type DiagramOutput = {
  mermaid: string;
  description: string;
};

// ── Documentation Types ───────────────────────────────────────────────────────
export type DocsOutput = {
  documentedCode: string;
  readme: string;
  openapi?: string;
  explanation: string;
};

// ── Quality Scorer Types ──────────────────────────────────────────────────────
export type QualityDimension = {
  name: string;
  score: number;
  description: string;
};

export type QualityOutput = {
  overall: number;
  grade: string;
  dimensions: QualityDimension[];
  summary: string;
  topIssues: string[];
};

// ── Performance Profiler Types ────────────────────────────────────────────────
export type Bottleneck = {
  name: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  location: string;
  impact: string;
  fix: string;
};

export type ProfilerOutput = {
  bottlenecks: Bottleneck[];
  suggestions: string[];
  estimatedImprovement: string;
  complexity: string;
};

// ── GitHub Repo Analyzer Types ────────────────────────────────────────────────
export type RepoAnalysisOutput = {
  repoName: string;
  language: string;
  fileCount: number;
  analysis: string;
  issues: Issue[];
  securityVulnerabilities: SecurityVulnerability[];
  score: number;
  architectureSummary: string;
  recommendations: string[];
};

// ── Refactor Types ────────────────────────────────────────────────────────────
export type RefactorOutput = {
  refactoredCode: string;
  explanation: string;
  improvements?: string[];
};

// ── Duplicate Detection Types ─────────────────────────────────────────────────
export type DuplicateBlock = {
  description: string;
  lines: string;
  similarity: number;
  refactorSuggestion: string;
};

export type DuplicateOutput = {
  duplicates: DuplicateBlock[];
  duplicationPercentage: number;
  summary: string;
};

// ── CI/CD Generator Types ─────────────────────────────────────────────────────
export type CICDOutput = {
  yaml: string;
  explanation: string;
  platform: string;
};

// ── File Analysis Types ───────────────────────────────────────────────────────
export type FileAnalysisOutput = {
  filename: string;
  language: string;
  linesOfCode: number;
  sizeKB: number;
  quality?: { score: number; issues: Issue[] };
  security?: { vulnerabilities: SecurityVulnerability[]; riskScore: number };
  complexity?: ComplexityResult;
};

// ── WebSocket Message Types ───────────────────────────────────────────────────
export type WSProgressMessage = {
  type: 'progress' | 'complete' | 'error' | 'stage_error';
  stage?: string;
  message?: string;
  percent?: number;
  results?: {
    quality?: { score: number; issues: Issue[] };
    security?: { vulnerabilities: SecurityVulnerability[]; riskScore: number };
    complexity?: ComplexityResult;
  };
};

// ── History Types ─────────────────────────────────────────────────────────────
export type HistoryEntry = {
  id: string;
  timestamp: Date;
  code?: string;
  codeSnippet?: string;
  language?: string;
  technicalDebtScore: number;
  issues: Issue[];
  securityVulnerabilities?: SecurityVulnerability[];
  toolName?: string;
  tags?: string[];
  starred?: boolean;
  notes?: string;
};

// ── Zod Schemas ───────────────────────────────────────────────────────────────
export const codeSchema = z.string().min(10, 'Code must be at least 10 characters long.');

export const stacks = [
  { value: 'nodejs-express', label: 'Node.js + Express' },
  { value: 'nodejs-fastify', label: 'Node.js + Fastify' },
  { value: 'python-fastapi', label: 'Python + FastAPI' },
  { value: 'python-django', label: 'Python + Django' },
  { value: 'python-flask', label: 'Python + Flask' },
  { value: 'nextjs', label: 'Next.js (App Router)' },
  { value: 'react-vite', label: 'React + Vite' },
  { value: 'go-gin', label: 'Go + Gin' },
  { value: 'go-fiber', label: 'Go + Fiber' },
  { value: 'rust-axum', label: 'Rust + Axum' },
  { value: 'java-spring', label: 'Java + Spring Boot' },
  { value: 'dotnet', label: '.NET / C#' },
  { value: 'flutter', label: 'Flutter (Dart)' },
  { value: 'react-native', label: 'React Native' },
  { value: 'svelte', label: 'SvelteKit' },
] as const;

export const diagramTypes = [
  { value: 'flowchart', label: 'Flowchart' },
  { value: 'sequence', label: 'Sequence Diagram' },
  { value: 'class', label: 'Class Diagram' },
  { value: 'er', label: 'Entity-Relationship' },
  { value: 'architecture', label: 'System Architecture' },
] as const;

export const cicdPlatforms = [
  { value: 'github-actions', label: 'GitHub Actions' },
  { value: 'gitlab-ci', label: 'GitLab CI/CD' },
  { value: 'jenkins', label: 'Jenkins' },
  { value: 'circleci', label: 'CircleCI' },
  { value: 'azure-devops', label: 'Azure DevOps' },
] as const;
