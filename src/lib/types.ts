import { z } from 'zod';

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
};

export type RefactorState = {
  status: 'idle' | 'loading' | 'success' | 'error';
  result?: {
    refactoredCode: string;
    explanation: string;
  };
  error?: string;
};

export type TestGenState = {
  status: 'idle' | 'loading' | 'success' | 'error';
  tests?: string;
  error?: string;
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type GeneratePerfectCodeOutput = {
  perfectCode: string;
  explanation: string;
};

export const codeSchema = z.string().min(10, 'Code must be at least 10 characters long.');
