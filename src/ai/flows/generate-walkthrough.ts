'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GenerateWalkthroughOutputSchema = z.object({
  walkthrough: z.string(),
});

export type GenerateWalkthroughOutput = z.infer<typeof GenerateWalkthroughOutputSchema>;

export async function generateWalkthrough(input: { code: string }): Promise<GenerateWalkthroughOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Explain code execution step-by-step. 
          Respond ONLY with JSON: {"walkthrough": "markdown string"}`,
        },
        {
          role: 'user',
          content: `Explain logic:\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return GenerateWalkthroughOutputSchema.parse({
      walkthrough: parsed.walkthrough || "No walkthrough generated."
    });
  } catch (error) {
    return { walkthrough: "Error generating walkthrough." };
  }
}
