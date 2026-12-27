export async function GET() {
  const base = process.env.PYTHON_BACKEND_URL || "http://127.0.0.1:8000";
  try {
    const response = await fetch(base + "/api/health", {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (response.ok && (await response.json()).status === "ok")
      return new Response(null, { status: 204 });
  } catch {
    /* Offline and timeout both mean the connection is unavailable. */
  }
  return new Response(null, { status: 503 });
}
