'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GenerateCodeExplanationsOutputSchema = z.object({
  explanation: z.string(),
});

export type GenerateCodeExplanationsOutput = z.infer<typeof GenerateCodeExplanationsOutputSchema>;

export async function generateCodeExplanations(input: { code: string, analysis: string }): Promise<GenerateCodeExplanationsOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Explain code improvements based on findings. 
          Respond ONLY with JSON: {"explanation": "string"}`,
        },
        {
          role: 'user',
          content: `Code:\n${input.code}\n\nFindings:\n${input.analysis}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return GenerateCodeExplanationsOutputSchema.parse({
      explanation: parsed.explanation || "No explanation available."
    });
  } catch (error) {
    return { explanation: "Failed to generate explanation." };
  }
}
