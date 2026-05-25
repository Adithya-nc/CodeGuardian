'use server';

import { z } from 'zod';

const AnalyzeCodeQualityOutputSchema = z.object({
  score: z.number().int().min(0).max(100),
  issues: z.array(z.object({
    title: z.string(),
    detail: z.string(),
    severity: z.enum(["High", "Medium", "Low"])
  })),
});

export type AnalyzeCodeQualityOutput = z.infer<typeof AnalyzeCodeQualityOutputSchema>;

export async function analyzeCodeQuality(input: { code: string }): Promise<AnalyzeCodeQualityOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/analyze-code-quality`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return AnalyzeCodeQualityOutputSchema.parse(data);
  } catch (error: any) {
    console.error("Error in analyzeCodeQuality:", error);
    return { score: 0, issues: [] };
  }
}
