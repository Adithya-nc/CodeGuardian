import type { Entry } from "./history-store";
import { dimensions } from "./sample";

export function mean(values: (number | null | undefined)[]) {
  const known = values.filter(
    (n): n is number => typeof n === "number" && Number.isFinite(n),
  );
  return known.length
    ? Math.round((10 * known.reduce((sum, n) => sum + n, 0)) / known.length) /
        10
    : null;
}

export function summarize(rows: Entry[]) {
  const real = rows.filter((e) => e.origin !== "Sample" && !e.report?.sample);
  const checked = real.filter((e) => e.report);
  const scored = real.filter(
    (e) => e.scored?.aiReviewed && Number.isFinite(e.scored.score),
  );
  return {
    count: real.length,
    checked: checked.length,
    scored: scored.length,
    score: mean(scored.map((e) => e.scored?.score)),
    issues: mean(checked.map((e) => e.report?.issues.length)),
    high: mean(
      checked.map(
        (e) => e.report?.issues.filter((i) => i.severity === "High").length,
      ),
    ),
    quality: dimensions.map((key) => ({
      key,
      value: mean(scored.map((e) => e.scored?.dimensions?.[key])),
    })),
  };
}

export function series(rows: Entry[], metric: "score" | "issues") {
  let total = 0;
  const points: {
    id: string;
    index: number;
    name: string;
    time: number;
    value: number;
    average: number;
  }[] = [];
  for (const entry of [...rows].reverse()) {
    if (entry.origin === "Sample" || entry.report?.sample) continue;
    const value =
      metric === "score" ? entry.scored?.score : entry.report?.issues.length;
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    total += value;
    const index = points.length + 1;
    points.push({
      id: entry.id,
      index,
      name: entry.name,
      time: entry.time,
      value,
      average: Math.round((10 * total) / index) / 10,
    });
  }
  return points;
}
