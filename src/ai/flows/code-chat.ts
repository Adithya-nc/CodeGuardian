'use server';

export async function askGuardian(input: { 
  code: string, 
  question: string, 
  context?: string 
}): Promise<string> {
  try {
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/code-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: input.code,
        question: input.question,
        context: input.context || ""
      }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return data.response || "Guardian could not respond.";
  } catch (error) {
    console.error("Error in askGuardian:", error);
    return "Guardian could not respond.";
  }
}
