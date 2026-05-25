export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await fetch(`${process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000'}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: body.code }),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return Response.json({ result: data.result });
  } catch (error: any) {
    console.error("Error in custom analyze route:", error);
    return Response.json({ result: "Failed to analyze code quality." }, { status: 500 });
  }
}
