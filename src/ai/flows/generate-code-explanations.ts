'use server';

import { z } from 'zod';

const GenerateCodeExplanationsOutputSchema = z.object({
  explanation: z.string(),
});

export type GenerateCodeExplanationsOutput = z.infer<typeof GenerateCodeExplanationsOutputSchema>;

export async function generateCodeExplanations(input: { code: string, analysis: string }): Promise<GenerateCodeExplanationsOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-code-explanations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code, analysis: input.analysis }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return GenerateCodeExplanationsOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in generateCodeExplanations:", error);
    return { explanation: "Failed to generate explanation." };
  }
}
