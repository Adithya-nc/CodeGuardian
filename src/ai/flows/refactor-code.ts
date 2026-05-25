'use server';

import { z } from 'zod';

const RefactorCodeOutputSchema = z.object({
  refactoredCode: z.string(),
  explanation: z.string()
});

export type RefactorCodeOutput = z.infer<typeof RefactorCodeOutputSchema>;

export async function refactorCode(input: { code: string, analysis: string }): Promise<RefactorCodeOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/refactor-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code, analysis: input.analysis }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return RefactorCodeOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in refactorCode:", error);
    return { refactoredCode: input.code, explanation: "Failed to refactor." };
  }
}
