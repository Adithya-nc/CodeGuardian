import { languages } from "./sample";

// Only unwrap an entire snippet. Never rewrite backticks inside the program.
// Chat copy buttons and manual selections sometimes omit the closing fence.
export function unwrapSnippet(text: string, ext: string): string {
  const lines = text.split("\n");
  const first = lines.findIndex((line) => line.trim());
  const header = lines[first]?.trim().toLowerCase();
  if (!header?.startsWith("```")) return text;
  const tag = header.slice(3).trim();
  if (tag && tag !== ext && tag !== languages[ext]?.toLowerCase()) return text;
  let last = lines.length - 1;
  while (last > first && !lines[last].trim()) last--;
  const closed = last > first && lines[last].trim() === "```";
  if (!closed && !tag) return text;
  const body = lines.slice(first + 1, closed ? last : undefined);
  if (body.some((line) => line.trimStart().startsWith("```"))) return text;
  return body.join("\n");
}
