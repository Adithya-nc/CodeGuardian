'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GeneratePerfectCodeOutputSchema = z.object({
  perfectCode: z.string(),
  explanation: z.string(),
});

export type GeneratePerfectCodeOutput = z.infer<typeof GeneratePerfectCodeOutputSchema>;

export async function generatePerfectCode(input: { code: string }): Promise<GeneratePerfectCodeOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a Senior Principal Engineer. Rewrite code to its NEAREST TO PERFECT version.
          GUIDELINES:
          - NEAREST BUT NOT 1:1: Optimize for INTENT and architectural elegance.
          - ELITE PATTERNS: Use idiomatic, clean, and performant patterns.
          - SIMPLICITY: Avoid "complicated" over-engineering.
          Return ONLY a JSON object: {"perfectCode": "...", "explanation": "..."}`,
        },
        {
          role: 'user',
          content: `Transform to perfection:\n\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return GeneratePerfectCodeOutputSchema.parse({
      perfectCode: parsed.perfectCode || input.code,
      explanation: parsed.explanation || "Refactored for architectural intent."
    });
  } catch (error) {
    return { perfectCode: input.code, explanation: "Failed to generate perfection." };
  }
}
