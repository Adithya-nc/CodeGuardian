'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const AnalyzeComplexityOutputSchema = z.object({
  timeComplexity: z.string(),
  spaceComplexity: z.string(),
  explanation: z.string(),
});

export type AnalyzeComplexityOutput = z.infer<typeof AnalyzeComplexityOutputSchema>;

export async function analyzeComplexity(input: { code: string }): Promise<AnalyzeComplexityOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Estimate Big O complexity. 
          Respond ONLY with JSON: {"timeComplexity": "O(n)", "spaceComplexity": "O(1)", "explanation": "..."}`,
        },
        {
          role: 'user',
          content: `Analyze complexity:\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return AnalyzeComplexityOutputSchema.parse({
      timeComplexity: parsed.timeComplexity || "O(?)",
      spaceComplexity: parsed.spaceComplexity || "O(?)",
      explanation: parsed.explanation || "No analysis available."
    });
  } catch (error) {
    return { timeComplexity: "Unknown", spaceComplexity: "Unknown", explanation: "Error analyzing complexity." };
  }
}
