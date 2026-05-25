'use server';

import { z } from 'zod';

const GenerateTestsOutputSchema = z.object({
  tests: z.string(),
});

export type GenerateTestsOutput = z.infer<typeof GenerateTestsOutputSchema>;

export async function generateTests(input: { code: string }): Promise<GenerateTestsOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-tests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return GenerateTestsOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in generateTests:", error);
    return { tests: "// Error generating tests." };
  }
}
