import { useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChartNoAxesColumn,
  ChartPie,
  ChevronDown,
  CircleAlert,
  CodeXml,
  FileCode2,
  Gauge,
  Info,
  ListChecks,
  ShieldCheck,
  ShieldAlert,
  Bug,
  Braces,
  BookOpen,
  FlaskConical,
  LoaderCircle,
} from "lucide-react";
import { FindingSearch, matchesFinding } from "./finding-search";
import { dimensions, type Report } from "./sample";

const levels = ["High", "Medium", "Low"] as const;
const icons = { High: CircleAlert, Medium: AlertTriangle, Low: Info };
const qualityIcons = [ShieldCheck, Braces, BookOpen, Gauge, FlaskConical];

function Health({ score }: { score: number | null }) {
  return (
    <div className="health-gauge">
      <svg viewBox="0 0 148 148" aria-hidden="true">
        <defs>
          <linearGradient id="arc" x1="0" y1="1" x2=".8" y2="0">
            <stop stopColor="#7650ff" />
            <stop offset="1" stopColor="#c1a3ff" />
          </linearGradient>
        </defs>
        <circle
          cx="74"
          cy="74"
          r="70"
          stroke="currentColor"
          strokeWidth="4"
          pathLength="100"
          strokeDasharray=".22 1.78"
          opacity=".35"
        />
        <circle cx="74" cy="74" r="58" stroke="var(--track)" strokeWidth="10" />
        {!!score && (
          <circle
            cx="74"
            cy="74"
            r="58"
            stroke="url(#arc)"
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={score + " 100"}
            transform="rotate(-90 74 74)"
          />
        )}
      </svg>
      <div>
        <strong>{score ?? "—"}</strong>
        <span>{score == null ? "Unscored" : "out of 100"}</span>
      </div>
    </div>
  );
}

function Wave() {
  return (
    <svg
      className="wave"
      preserveAspectRatio="none"
      viewBox="0 0 1100 190"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ribbon">
          <stop stopColor="#9965ff" stopOpacity="0" />
          <stop offset=".38" stopColor="#8952fc" stopOpacity=".15" />
          <stop offset=".86" stopColor="#9968ff" stopOpacity=".64" />
          <stop offset="1" stopColor="#a17cff" stopOpacity=".4" />
        </linearGradient>
      </defs>
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          d={`M 130 ${182 + i * 1.9} C 365 ${194 - i * 1.7} 450 ${100 + i * 3} 635 ${167 + i * 0.8} S 935 ${208 - i * 4.2} 1110 ${62 + i * 4}`}
          fill="none"
          stroke="url(#ribbon)"
          strokeWidth=".85"
        />
      ))}
    </svg>
  );
}

type Props = {
  report: Report;
  lines: number;
  name: string;
  viewSource: (line?: number) => void;
  security: () => void;
  retryReview: () => void;
  cleanup: () => void;
  pending: boolean;
  busy: boolean;
};
export function ReportView({
  report,
  lines,
  name,
  viewSource,
  security,
  retryReview,
  cleanup,
  pending,
  busy,
}: Props) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<number>();
  const list = useRef<HTMLElement>(null);
  const issues = report.issues,
    total = issues.length;
  const visible = issues.filter((i) => matchesFinding(i, filter, query));
  const counts = levels.map(
    (level) => issues.filter((i) => i.severity === level).length,
  );
  const localOnly = !report.aiReviewed && !report.sample;
  const score =
    localOnly || (report.score === 0 && !total) ? null : (report.score ?? null);
  const grade = report.appliedRevision
    ? "Revision applied"
    : report.localOnly
      ? "Quick scan complete"
      : score == null
        ? "Score unavailable"
        : score >= 90
          ? "Excellent"
          : score >= 80
            ? "Good"
            : score >= 65
              ? "Fair"
              : score >= 45
                ? "Needs work"
                : "Poor";
  const summary = report.appliedRevision
    ? "Showing local findings for the revised code. Run your tests to verify behavior."
    : report.localOnly
      ? "Checked on the server without sending code to AI providers."
      : localOnly
        ? "AI review unavailable. Showing local checks only."
        : !total && score == null
          ? "Incomplete assessment. Run the analysis again."
          : counts[0]
            ? `Start with the ${counts[0] === 1 ? "high-severity issue" : counts[0] + " high-severity issues"}.`
            : total
              ? "Review the findings below before merging."
              : "No issues found in the completed checks.";
  function showLevel(level: string) {
    setFilter(level);
    setQuery("");
    setExpanded(undefined);
    list.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <div className="report-grid">
      <section className="sheet hero">
        <Wave />
        <Health score={score} />
        <div className="assessment">
          <div className="eyebrow">
            <Activity />
            Code health
          </div>
          <h2>{grade}</h2>
          <p>{summary}</p>
          <button onClick={() => viewSource()}>
            <CodeXml />
            View source <ArrowRight />
          </button>
        </div>
        <div className="stats">
          <button onClick={() => showLevel("All")}>
            <span>
              <Bug />
              Total issues
            </span>
            <strong>{total}</strong>
          </button>
          <button className="High" onClick={() => showLevel("High")}>
            <span>
              <AlertTriangle />
              High severity
            </span>
            <strong>{counts[0]}</strong>
          </button>
          <button onClick={() => viewSource()}>
            <span>
              <FileCode2 />
              Lines of code
            </span>
            <strong>{lines.toLocaleString("en-US")}</strong>
          </button>
        </div>
      </section>
      <section className="sheet dimensions">
        <h2>
          <ChartNoAxesColumn />
          Quality dimensions{" "}
          <button
            className="hint"
            title="About quality scores"
            popoverTarget="score-help"
          >
            <Info />
          </button>
        </h2>
        <div id="score-help" popover="auto">
          These are estimates on a 100-point scale. Higher is better. The
          overall score also considers local findings. Sample reports use
          illustrative scores.
        </div>
        {report.dimensions ? (
          <div className="bars">
            {dimensions.map((metric, index) => {
              const Icon = qualityIcons[index],
                value = report.dimensions![metric];
              return (
                <div key={metric}>
                  <span>
                    <Icon />
                    {metric}
                  </span>
                  <div className="meter">
                    <i style={{ width: value + "%" }} />
                  </div>
                  <strong>{value}</strong>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="unavailable">
            <Gauge />
            {report.localOnly
              ? "Quality scores require an AI review."
              : "No dimension scores returned for this review."}
          </div>
        )}
      </section>
      <section className="sheet distribution">
        <h2>
          <ChartPie />
          Issue severity
        </h2>
        <div className="severity-body">
          <div className="donut">
            <svg viewBox="0 0 140 140" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r="57"
                stroke="var(--track)"
                pathLength="100"
              />
              {levels.map((level, i) => {
                if (!counts[i]) return null;
                const start =
                  (counts.slice(0, i).reduce((a, b) => a + b, 0) * 100) / total;
                const size = (100 * counts[i]) / total;
                const gap = size === 100 ? 0 : Math.min(1.1, size / 3);
                return (
                  <circle
                    key={level}
                    className={level}
                    cx="70"
                    cy="70"
                    r="57"
                    pathLength="100"
                    stroke="var(--tone)"
                    strokeDasharray={size - gap + " 100"}
                    strokeDashoffset={-start - gap / 2}
                    transform="rotate(-90 70 70)"
                  />
                );
              })}
            </svg>
            <div>
              <strong>{total}</strong>
              <span>{total === 1 ? "Issue" : "Issues"}</span>
            </div>
          </div>
          <div className="legend">
            {levels.map((level, i) => (
              <button
                key={level}
                onClick={() => showLevel(level)}
                className={level}
              >
                <i />
                {level}
                <strong>{counts[i]}</strong>
                <span>
                  {total ? Math.round((100 * counts[i]) / total) : 0}%
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section ref={list} className="sheet identified">
        <div className="table-heading">
          <h2>
            <ListChecks />
            Identified issues <b>{total}</b>
          </h2>
          {total > 0 && (
            <FindingSearch
              query={query}
              change={(value) => {
                setQuery(value);
                setExpanded(undefined);
              }}
              count={visible.length}
              total={total}
            />
          )}
          <div className="segments" aria-label="Filter by severity">
            {["All", ...levels].map((level) => (
              <button
                key={level}
                aria-pressed={filter === level}
                onClick={() => {
                  setFilter(level);
                  setExpanded(undefined);
                }}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
        {localOnly && (
          <div role="status" className="review-warning">
            <Info />
            <div>
              <strong>
                {report.localOnly && !report.appliedRevision
                  ? "Quick scan"
                  : "Local checks only"}
              </strong>
              <div>
                {report.localOnly
                  ? "Run an AI review for additional logic and edge-case checks."
                  : report.aiWarning || "AI review was unavailable."}
              </div>
            </div>
            <div className="scan-buttons">
              {report.cleanupAvailable && (
                <button className="btn" disabled={busy} onClick={cleanup}>
                  Preview cleanup
                </button>
              )}
              <button className="btn" disabled={busy} onClick={retryReview}>
                {report.localOnly ? "Run AI review" : "Retry review"}
              </button>
            </div>
          </div>
        )}
        {visible.map((item, i) => {
          const Icon = icons[item.severity],
            open = expanded === i;
          return (
            <div key={i} className={"finding-row " + item.severity}>
              <button
                className="finding-heading"
                aria-expanded={open}
                onClick={() => setExpanded(open ? undefined : i)}
              >
                <span className="severity">
                  <Icon />
                  {item.severity}
                </span>
                <strong>{item.title}</strong>
                <span className="location">
                  <span>{name}</span>Line {item.line}
                </span>
                <ChevronDown />
              </button>
              {open && (
                <div className="finding-body">
                  <p>{item.detail}</p>
                  <button onClick={() => viewSource(item.line)}>
                    Go to line {item.line}
                    <ArrowRight />
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {!visible.length && (
          <div className="unavailable">
            {query.trim()
              ? "No matches. Try another search or severity."
              : total
                ? "No findings at this severity."
                : "No findings from completed checks."}
          </div>
        )}
      </section>
      <section className="sheet security">
        <div className="table-heading">
          <h2>
            <ShieldAlert />
            Security review
          </h2>
          <button className="btn" disabled={busy} onClick={security}>
            {pending ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <ShieldCheck />
            )}
            {pending
              ? "Checking…"
              : report.security
                ? "Check again"
                : "Run security check"}
          </button>
        </div>
        {report.security ? (
          <div className="security-result">
            <strong>Risk score {report.security.riskScore}/100</strong>
            {report.security.vulnerabilities.length === 0 ? (
              <p>No vulnerabilities reported by this check.</p>
            ) : (
              report.security.vulnerabilities.map((v, i) => (
                <div key={i}>
                  <h3>
                    {v.severity} · {v.title}
                  </h3>
                  <p>
                    {v.detail} {v.recommendation}
                  </p>
                </div>
              ))
            )}
          </div>
        ) : (
          <p>
            Security has not been assessed. This optional check sends the file
            for a separate review.
          </p>
        )}
      </section>
    </div>
  );
}
