'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const RefactorCodeOutputSchema = z.object({
  refactoredCode: z.string(),
  explanation: z.string()
});

export type RefactorCodeOutput = z.infer<typeof RefactorCodeOutputSchema>;

export async function refactorCode(input: { code: string, analysis: string }): Promise<RefactorCodeOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Refactor code to improve performance and readability. 
          Return JSON: {"refactoredCode": "...", "explanation": "..."}`,
        },
        {
          role: 'user',
          content: `Refactor this:\n${input.code}\n\nFindings:\n${input.analysis}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return RefactorCodeOutputSchema.parse({
      refactoredCode: parsed.refactoredCode || input.code,
      explanation: parsed.explanation || "Refactoring applied."
    });
  } catch (error) {
    return { refactoredCode: input.code, explanation: "Failed to refactor." };
  }
}
