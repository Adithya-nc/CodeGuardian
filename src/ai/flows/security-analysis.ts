'use server';

import { Groq } from 'groq-sdk';
import { z } from 'zod';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const SecurityAnalysisOutputSchema = z.object({
  vulnerabilities: z.array(z.object({
    title: z.string(),
    detail: z.string(),
    severity: z.enum(["Critical", "High", "Medium", "Low"]),
    cwe: z.string(),
  })),
});

export type SecurityAnalysisOutput = z.infer<typeof SecurityAnalysisOutputSchema>;

export async function securityAnalysis(input: { code: string }): Promise<SecurityAnalysisOutput> {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Scan code for security flaws (OWASP/CWE). 
          Respond ONLY with JSON: {"vulnerabilities": [{title, detail, severity, cwe}]}`,
        },
        {
          role: 'user',
          content: `Analyze security:\n${input.code}`,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    const content = chatCompletion.choices[0].message.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonString);
    
    return SecurityAnalysisOutputSchema.parse({
      vulnerabilities: Array.isArray(parsed.vulnerabilities) ? parsed.vulnerabilities : []
    });
  } catch (error) {
    return { vulnerabilities: [] };
  }
}
