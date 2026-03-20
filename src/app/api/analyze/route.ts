import { Groq } from "groq-sdk";

export async function POST(req: Request) {
  const body = await req.json();

  const client = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  const chat = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      { role: "system", content: "You are a helpful code analysis assistant." },
      { role: "user", content: body.code }
    ],
  });

  return Response.json({
    result: chat.choices[0].message.content,
  });
}
