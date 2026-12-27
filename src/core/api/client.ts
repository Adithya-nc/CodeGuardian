/**
 * CodeGuardian API Client
 * Typed fetch wrappers for all Python backend endpoints.
 */
import { env } from '@/config/env';

import type {
  AnalysisResult,
  BugFixOutput,
  CICDOutput,
  ComplexityResult,
  DependencyOutput,
  DiagramOutput,
  DocsOutput,
  DuplicateOutput,
  FileAnalysisOutput,
  GenerateProjectInput,
  GenerateProjectOutput,
  ProfilerOutput,
  QualityOutput,
  RefactorOutput,
  RepoAnalysisOutput,
  SecurityVulnerability,
  Issue,
} from '@/lib/types';

const API_URL = env.API_URL || 'http://localhost:8000';

// ── Core Fetch Utility ────────────────────────────────────────────────────────
async function apiFetch<T>(endpoint: string, body?: unknown, method = 'POST'): Promise<T> {
  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let detail = `API error ${res.status}`;
    try {
      const err = await res.json();
      detail = err.detail || detail;
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

// ── Health Check ──────────────────────────────────────────────────────────────
export async function checkHealth(): Promise<{ status: string; version: string }> {
  const res = await fetch(`${API_URL}/api/health`);
  if (!res.ok) throw new Error('Backend offline');
  return res.json();
}

// ── Existing Analysis Endpoints ────────────────────────────────────────────────
export async function analyzeCodeQuality(code: string) {
  return apiFetch<{ score: number; issues: Issue[] }>('/api/analyze-code-quality', { code });
}

export async function analyzeComplexity(code: string): Promise<ComplexityResult> {
  return apiFetch<ComplexityResult>('/api/analyze-complexity', { code });
}

export async function analyzeSecurityVulnerabilities(code: string): Promise<{ vulnerabilities: SecurityVulnerability[]; riskScore: number }> {
  return apiFetch('/api/security-analysis', { code });
}

export async function generateWalkthrough(code: string): Promise<{ walkthrough: string }> {
  return apiFetch('/api/generate-walkthrough', { code });
}

export async function generateCodeExplanations(code: string, analysis: string): Promise<{ explanation: string }> {
  return apiFetch('/api/generate-code-explanations', { code, analysis });
}

export async function generateDocumentation(code: string) {
  return apiFetch<{ documentedCode: string; readme: string; explanation: string }>('/api/generate-documentation', { code });
}

export async function generatePerfectCode(code: string) {
  return apiFetch<{ perfectCode: string; explanation: string }>('/api/generate-perfect-code', { code });
}

export async function generateTests(code: string) {
  return apiFetch<{ tests: string; framework: string }>('/api/generate-tests', { code });
}

export async function refactorCode(code: string, analysis: string, goal?: string): Promise<RefactorOutput> {
  return apiFetch<RefactorOutput>('/api/refactor-code', { code, analysis, goal });
}

export async function codeChat(code: string, question: string, context?: string, history?: Array<{ role: string; content: string }>) {
  return apiFetch<{ response: string }>('/api/code-chat', { code, question, context, history });
}

// ── Full Parallel Analysis (replaces Firebase AI calls) ────────────────────────
export async function runFullAnalysis(code: string): Promise<AnalysisResult> {
  const [qualityResult, securityResult, complexityResult, walkthroughResult] = await Promise.allSettled([
    analyzeCodeQuality(code),
    analyzeSecurityVulnerabilities(code),
    analyzeComplexity(code),
    generateWalkthrough(code),
  ]);

  // Missing assessments cannot be interpreted as a zero-risk report.
  if (qualityResult.status === 'rejected' || securityResult.status === 'rejected') {
    throw new Error('Analysis incomplete. Quality and security checks must both finish. Please retry.');
  }
  const quality = qualityResult.value;
  const security = securityResult.value;
  if (!Array.isArray(quality?.issues) || !Number.isFinite(quality.score) ||
      !Array.isArray(security?.vulnerabilities) || !Number.isFinite(security.riskScore) ||
      (quality.score === 0 && quality.issues.length === 0)) {
    throw new Error('Analysis incomplete. The service returned inconsistent results. Please retry.');
  }
  const complexity = complexityResult.status === 'fulfilled' ? complexityResult.value : undefined;
  const walkthrough = walkthroughResult.status === 'fulfilled' ? walkthroughResult.value.walkthrough : '';

  let explanation = 'The completed checks returned no findings.';
  if (quality.issues.length > 0 || security.vulnerabilities.length > 0) {
    try {
      const expResult = await generateCodeExplanations(
        code,
        JSON.stringify({ issues: quality.issues, vulnerabilities: security.vulnerabilities }, null, 2)
      );
      explanation = expResult.explanation;
    } catch {
      explanation = 'Review the issues listed below for improvement opportunities.';
    }
  }

  return {
    score: quality.score,
    issues: quality.issues,
    explanation,
    securityVulnerabilities: security.vulnerabilities,
    riskScore: security.riskScore,
    complexity,
    walkthrough,
  };
}

// ── New Tool Endpoints ─────────────────────────────────────────────────────────
export async function generateProject(input: GenerateProjectInput): Promise<GenerateProjectOutput> {
  return apiFetch<GenerateProjectOutput>('/api/generate-project', input);
}

export async function fixBugs(code: string, error: string, language?: string): Promise<BugFixOutput> {
  return apiFetch<BugFixOutput>('/api/fix-bugs', { code, error, language });
}

export async function scanDependencies(manifest: string, ecosystem?: string): Promise<DependencyOutput> {
  return apiFetch<DependencyOutput>('/api/scan-dependencies', { manifest, ecosystem });
}

export async function generateDiagram(code: string, diagramType?: string): Promise<DiagramOutput> {
  return apiFetch<DiagramOutput>('/api/generate-diagram', { code, diagramType });
}

export async function generateDocs(code: string, docType?: string): Promise<DocsOutput> {
  return apiFetch<DocsOutput>('/api/generate-docs', { code, docType });
}

export async function scoreQuality(code: string): Promise<QualityOutput> {
  return apiFetch<QualityOutput>('/api/score-quality', { code });
}

export async function profilePerformance(code: string): Promise<ProfilerOutput> {
  return apiFetch<ProfilerOutput>('/api/profile-performance', { code });
}

export async function analyzeGithubRepo(repoUrl: string, branch?: string): Promise<RepoAnalysisOutput> {
  return apiFetch<RepoAnalysisOutput>('/api/analyze-github', { repoUrl, branch });
}

export async function smartRefactor(code: string, goal: string, analysis?: string): Promise<RefactorOutput> {
  return apiFetch<RefactorOutput>('/api/smart-refactor', { code, goal, analysis: analysis || '' });
}

export async function generateTestsAdvanced(code: string) {
  return apiFetch<{ unitTests: string; integrationTests: string; testDescription: string; framework: string; coverage: string }>(
    '/api/generate-tests-advanced',
    { code }
  );
}

export async function detectDuplicates(code: string): Promise<DuplicateOutput> {
  return apiFetch<DuplicateOutput>('/api/detect-duplicates', { code });
}

export async function generateCICD(stack: string, platform?: string, steps?: string[]): Promise<CICDOutput> {
  return apiFetch<CICDOutput>('/api/generate-cicd', { stack, platform, steps });
}

// ── Phase 15: Enterprise Analyzer ──────────────────────────────────────────────
import type { EnterpriseReport, ApplyFixInput, ApplyFixOutput } from '@/lib/types';

export async function runEnterpriseAnalysis(code: string): Promise<EnterpriseReport> {
  return apiFetch<EnterpriseReport>('/api/v2/analyze', { code });
}

export async function applyIssueFix(input: ApplyFixInput): Promise<ApplyFixOutput> {
  return apiFetch<ApplyFixOutput>('/api/apply-issue-fix', input);
}

// ── File Upload Analyzer ───────────────────────────────────────────────────────
export async function analyzeFile(file: File, analysisTypes = 'quality,security,complexity'): Promise<FileAnalysisOutput> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('analysis_types', analysisTypes);

  const res = await fetch(`${API_URL}/api/analyze-file`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).detail || `File analysis failed (${res.status})`);
  }

  return res.json() as Promise<FileAnalysisOutput>;
}

// ── WebSocket Analysis ─────────────────────────────────────────────────────────
export function createAnalysisWebSocket(
  code: string,
  onProgress: (percent: number, message: string, stage: string) => void,
  onComplete: (results: AnalysisResult) => void,
  onError: (error: string) => void
): () => void {
  const wsUrl = API_URL.replace('http://', 'ws://').replace('https://', 'wss://');
  const ws = new WebSocket(`${wsUrl}/ws/analysis`);

  ws.onopen = () => {
    ws.send(JSON.stringify({ code }));
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'progress') {
        onProgress(msg.percent || 0, msg.message || '', msg.stage || '');
      } else if (msg.type === 'complete') {
        const r = msg.results || {};
        onComplete({
          score: r.quality?.score || 0,
          issues: r.quality?.issues || [],
          explanation: '',
          securityVulnerabilities: r.security?.vulnerabilities || [],
          riskScore: r.security?.riskScore || 0,
          complexity: r.complexity,
        });
      } else if (msg.type === 'error') {
        onError(msg.message || 'Analysis failed');
      }
    } catch {
      onError('Failed to parse server message');
    }
  };

  ws.onerror = () => onError('WebSocket connection failed. Is the backend running?');

  // Return cleanup function
  return () => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  };
}
