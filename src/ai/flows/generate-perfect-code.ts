'use server';

import { z } from 'zod';

const GeneratePerfectCodeOutputSchema = z.object({
  perfectCode: z.string(),
  explanation: z.string(),
});

export type GeneratePerfectCodeOutput = z.infer<typeof GeneratePerfectCodeOutputSchema>;

export async function generatePerfectCode(input: { code: string }): Promise<GeneratePerfectCodeOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-perfect-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return GeneratePerfectCodeOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in generatePerfectCode:", error);
    return { perfectCode: input.code, explanation: "Failed to generate perfection." };
  }
}
