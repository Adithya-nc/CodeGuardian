'use server';

import { z } from 'zod';

const GenerateWalkthroughOutputSchema = z.object({
  walkthrough: z.string(),
});

export type GenerateWalkthroughOutput = z.infer<typeof GenerateWalkthroughOutputSchema>;

export async function generateWalkthrough(input: { code: string }): Promise<GenerateWalkthroughOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-walkthrough`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return GenerateWalkthroughOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in generateWalkthrough:", error);
    return { walkthrough: "Error generating walkthrough." };
  }
}
