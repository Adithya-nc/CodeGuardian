'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GenerateDocumentationOutputSchema = z.object({
  documentedCode: z.string(),
  explanation: z.string(),
});

export type GenerateDocumentationOutput = z.infer<typeof GenerateDocumentationOutputSchema>;

export async function generateDocumentation(input: { code: string }): Promise<GenerateDocumentationOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Add JSDoc/TSDoc to code. 
          Return JSON: {"documentedCode": "...", "explanation": "..."}`,
        },
        {
          role: 'user',
          content: `Document this:\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return GenerateDocumentationOutputSchema.parse({
      documentedCode: parsed.documentedCode || input.code,
      explanation: parsed.explanation || "Documentation applied."
    });
  } catch (error) {
    return { documentedCode: input.code, explanation: "Failed to generate docs." };
  }
}
