'use server';

import { Groq } from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function askGuardian(input: { 
  code: string, 
  question: string, 
  context?: string 
}): Promise<string> {
  const chatCompletion = await groq.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: `You are the CodeGuardian architect. Answer code questions based on context.`,
      },
      {
        role: 'user',
        content: `Code:\n${input.code}\n\nContext:\n${input.context}\n\nQuestion: ${input.question}`,
      },
    ],
    model: "llama-3.1-8b-instant",
  });

  return chatCompletion.choices[0].message.content || "Guardian could not respond.";
}
