'use server';

import { z } from 'zod';

const AnalyzeComplexityOutputSchema = z.object({
  timeComplexity: z.string(),
  spaceComplexity: z.string(),
  explanation: z.string(),
});

export type AnalyzeComplexityOutput = z.infer<typeof AnalyzeComplexityOutputSchema>;

export async function analyzeComplexity(input: { code: string }): Promise<AnalyzeComplexityOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/analyze-complexity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return AnalyzeComplexityOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in analyzeComplexity:", error);
    return { timeComplexity: "Unknown", spaceComplexity: "Unknown", explanation: "Error analyzing complexity." };
  }
}
