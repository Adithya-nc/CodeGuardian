'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const AnalyzeCodeQualityOutputSchema = z.object({
  score: z.number().int().min(0).max(100),
  issues: z.array(z.object({
    title: z.string(),
    detail: z.string(),
    severity: z.enum(["High", "Medium", "Low"])
  })),
});

export type AnalyzeCodeQualityOutput = z.infer<typeof AnalyzeCodeQualityOutputSchema>;

export async function analyzeCodeQuality(input: { code: string }): Promise<AnalyzeCodeQualityOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Perform a rigorous code quality audit. Be objective and architectural.
          Respond ONLY with a valid JSON object:
          {
            "score": 0-100 (where 100 is flawless),
            "issues": [{"title": "string", "detail": "string", "severity": "High" | "Medium" | "Low"}]
          }`,
        },
        {
          role: 'user',
          content: `Audit this code:\n\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return AnalyzeCodeQualityOutputSchema.parse({
      score: typeof parsed.score === 'number' ? parsed.score : 0,
      issues: Array.isArray(parsed.issues) ? parsed.issues : []
    });
  } catch (error: any) {
    return { score: 0, issues: [] };
  }
}
