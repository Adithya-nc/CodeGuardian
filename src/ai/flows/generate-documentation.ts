'use server';

import { z } from 'zod';

const GenerateDocumentationOutputSchema = z.object({
  documentedCode: z.string(),
  explanation: z.string(),
});

export type GenerateDocumentationOutput = z.infer<typeof GenerateDocumentationOutputSchema>;

export async function generateDocumentation(input: { code: string }): Promise<GenerateDocumentationOutput> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/generate-documentation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: input.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return GenerateDocumentationOutputSchema.parse(data);
  } catch (error) {
    console.error("Error in generateDocumentation:", error);
    return { documentedCode: input.code, explanation: "Failed to generate docs." };
  }
}
