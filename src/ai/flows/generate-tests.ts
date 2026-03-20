'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GenerateTestsOutputSchema = z.object({
  tests: z.string(),
});

export type GenerateTestsOutput = z.infer<typeof GenerateTestsOutputSchema>;

export async function generateTests(input: { code: string }): Promise<GenerateTestsOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Generate Vitest/Jest unit tests. 
          Return JSON: {"tests": "..."}`,
        },
        {
          role: 'user',
          content: `Generate tests for:\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return GenerateTestsOutputSchema.parse({
      tests: parsed.tests || "// Failed to generate tests."
    });
  } catch (error) {
    return { tests: "// Error generating tests." };
  }
}
