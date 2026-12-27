import { z } from "zod";

const requestSchema = z.object({
  code: z.string().min(1).max(32768),
  language: z.string().max(20),
  findings: z.array(z.string().max(1000)).max(80).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  if (
    ![
      "review",
      "quick-scan",
      "local-cleanup",
      "security-analysis",
      "generate-perfect-code",
      "generate-tests",
      "generate-documentation",
    ].includes(action)
  ) {
    return new Response(null, { status: 404 });
  }
  const body = requestSchema.safeParse(await request.json().catch(() => null));
  if (
    !body.success ||
    new TextEncoder().encode(body.data.code).length > 32768
  ) {
    return Response.json(
      { message: "Use a source file up to 32 KiB." },
      { status: 422 },
    );
  }
  const base = process.env.PYTHON_BACKEND_URL || "http://127.0.0.1:8000";
  try {
    const response = await fetch(base + "/api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body.data),
      cache: "no-store",
      signal: AbortSignal.timeout(150000),
    });
    if (!response.ok)
      return Response.json(
        { message: "Request failed. Check the language or try again later." },
        { status: response.status },
      );
    return Response.json(await response.json(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { message: "Review service unavailable. Try again later." },
      { status: 503 },
    );
  }
}
