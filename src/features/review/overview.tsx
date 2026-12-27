import { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  FileCode2,
  Plus,
  Upload,
} from "lucide-react";
import { languages } from "./sample";
import { series, summarize } from "./metrics";
import type { Entry } from "./history-store";

export function entryLabel(row: Entry) {
  const first = (row.inserted || row.code)
    .trim()
    .split("\n", 1)[0]
    .slice(0, 80);
  return row.name.startsWith("untitled.") && first ? first : row.name;
}
export function issueCount(n: number) {
  return n === 1 ? "1 issue" : n + " issues";
}
export function when(time: number) {
  return new Date(time).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
type Props = {
  entries: Entry[];
  ready: boolean;
  open: (e: Entry) => void;
  history: () => void;
  start: () => void;
  upload: () => void;
  sample: () => void;
};

function Trend({ rows }: { rows: Entry[] }) {
  const [choice, setChoice] = useState<"score" | "issues">();
  const metric =
    choice ??
    (rows.some((r) => r.scored) || !rows.some((r) => r.report)
      ? "score"
      : "issues");
  const points = series(rows, metric);
  return (
    <section className="sheet trend">
      <div className="ledger-head">
        <h2>Review trends</h2>
        <div className="segments">
          <button
            aria-pressed={metric === "score"}
            onClick={() => setChoice("score")}
          >
            Score
          </button>
          <button
            aria-pressed={metric === "issues"}
            onClick={() => setChoice("issues")}
          >
            Issues
          </button>
        </div>
      </div>
      <div className="trend-key">
        <span>Running average</span>
        <span>Per submission</span>
      </div>
      <div className="plot">
        {points.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={points}
              margin={{ top: 10, left: 0, right: 18, bottom: 0 }}
              accessibilityLayer
            >
              <defs>
                <linearGradient id="mean-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--accent)"
                    stopOpacity={0.19}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--accent)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--edge)"
                strokeDasharray="3 4"
              />
              <YAxis
                width={34}
                domain={
                  metric === "score"
                    ? [0, 100]
                    : [0, (n: number) => Math.max(1, Math.ceil(n))]
                }
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "var(--muted)" }}
              />
              <XAxis
                dataKey="index"
                tickFormatter={(n) => "#" + n}
                interval="preserveStartEnd"
                minTickGap={23}
                tickMargin={9}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "var(--muted)" }}
              />
              <Tooltip
                isAnimationActive={false}
                content={({ payload }) => {
                  const point = payload?.[0]?.payload as
                    (typeof points)[number] | undefined;
                  return point ? (
                    <div className="plot-tip">
                      #{point.index} · {point.name}
                      <br />
                      {when(point.time)}
                      <strong>
                        Average {point.average} ·{" "}
                        {metric === "score" ? "Score" : "Issues"} {point.value}
                      </strong>
                    </div>
                  ) : null;
                }}
              />
              <Line
                dataKey="value"
                stroke="var(--teal)"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={points.length < 40 ? { r: 3, fill: "var(--teal)" } : false}
                isAnimationActive={false}
              />
              <Area
                type="linear"
                dataKey="average"
                stroke="var(--accent)"
                strokeWidth={2.6}
                fill="url(#mean-fill)"
                dot={
                  points.length < 24
                    ? { r: 3.5, strokeWidth: 2, fill: "var(--paper)" }
                    : false
                }
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="plot-empty">
            <ChartNoAxesCombined />
            <strong>
              {metric === "score" ? "No scores yet" : "No scans yet"}
            </strong>
            <span>
              {metric === "score"
                ? "Analyze code with AI to plot your first score."
                : "Use Quick scan or AI review to track issues."}
            </span>
          </div>
        )}
      </div>
      <p>
        {points.length
          ? `#1 is the earliest ${metric === "score" ? "scored" : "checked"} submission. Each contributes once.`
          : "Unscored drafts stay in history."}
      </p>
    </section>
  );
}

export default function Overview({
  entries,
  ready,
  open,
  history,
  start,
  upload,
  sample,
}: Props) {
  const [scope, setScope] = useState("Paste");
  const [range, setRange] = useState(0);
  const since = range ? Date.now() - range * 86400000 : 0;
  const rows = entries.filter(
    (r) =>
      r.origin !== "Sample" &&
      !r.report?.sample &&
      (scope === "all" || r.origin === scope) &&
      r.time >= since,
  );
  const stats = summarize(rows);
  const recent = entries.filter((e) => e.origin !== "Sample").slice(0, 5);
  return (
    <div className="ledger">
      <div className="ledger-title">
        <div>
          <h1>Dashboard</h1>
          <p>Code quality across your submissions</p>
        </div>
        <div className="ledger-actions">
          <button className="btn" onClick={upload}>
            <Upload />
            Upload file
          </button>
          <button className="btn primary" onClick={start}>
            <Plus />
            New analysis
          </button>
        </div>
      </div>
      <div className="ledger-head scope">
        <h2>Overview</h2>
        <div className="ledger-actions">
          <select
            aria-label="Submission source"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            <option value="Paste">Pasted code</option>
            <option value="Upload">Uploads</option>
            <option value="all">All sources</option>
          </select>
          <select
            aria-label="Time range"
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
          >
            <option value={0}>All time</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>
      <div className="kpis sheet">
        {[
          [
            scope === "Paste"
              ? "Pastes"
              : scope === "Upload"
                ? "Uploads"
                : "Submissions",
            stats.count,
            `${stats.checked} checked`,
          ],
          ["Average score", stats.score, `${stats.scored} scored`],
          ["Issues per review", stats.issues, "All severities"],
          ["High severity", stats.high, "Issues per review"],
        ].map(([key, value, detail], i) => (
          <div key={key}>
            <span>{key}</span>
            <strong>
              {ready ? (value ?? "—") : "…"}
              {i === 1 && value != null && <small> / 100</small>}
            </strong>
            <span>{detail}</span>
          </div>
        ))}
      </div>
      <div className="insights">
        <Trend rows={rows} />
        <section className="sheet qualities">
          <h2>Average quality</h2>
          <p>Latest available AI scores · out of 100</p>
          {stats.quality.map(({ key, value }) => (
            <div key={key} className="quality-line">
              <div>
                <span>{key}</span>
                <b>{value ?? "—"}</b>
              </div>
              <div>
                <i style={{ width: (value ?? 0) + "%" }} />
              </div>
            </div>
          ))}
        </section>
      </div>
      <section className="sheet recent">
        <div className="ledger-head">
          <h2>Recent activity</h2>
          <button className="ledger-link" onClick={history}>
            View history
            <ArrowRight />
          </button>
        </div>
        {recent.map((row) => (
          <button
            className="recent-item"
            key={row.id}
            onClick={() => open(row)}
          >
            <span>
              <FileCode2 />
              <b>{entryLabel(row)}</b>
            </span>
            <span>{languages[row.ext]}</span>
            <span>
              {row.report ? issueCount(row.report.issues.length) : "Draft"}
            </span>
            <span>{when(row.time)}</span>
            <ArrowUpRight />
          </button>
        ))}
        {!recent.length && ready && (
          <div className="start-hint">
            <span>Paste code in Deep Analyzer to save your first version.</span>
            <button className="ledger-link" onClick={sample}>
              Explore sample report
              <ArrowRight />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
