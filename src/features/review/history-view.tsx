import { useState } from "react";
import {
  Bookmark,
  ChevronDown,
  Download,
  FileCode2,
  GitCompareArrows,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { diffLines } from "diff";
import type { Entry, Activity } from "./history-store";
import { languages } from "./sample";
import { entryLabel, issueCount, when } from "./overview";

type Props = {
  entries: Entry[];
  ready: boolean;
  open: (row: Entry) => void;
  pin: (row: Entry) => void;
  remove: (id: string) => void;
  download: (file: string, content: string) => void;
  start: () => void;
};

const taskLabels: Record<string, string> = {
  review: "AI review",
  "security-analysis": "Security review",
  "quick-scan": "Quick scan",
  "generate-perfect-code": "Perfect Code",
  "local-cleanup": "Python cleanup",
  "generate-tests": "Unit tests",
  "generate-documentation": "Documentation",
};

function ActivityDetails({ run }: { run: Activity }) {
  const result = run.result;
  if (run.error) return <p>{run.error}</p>;
  if (typeof result === "string") return <pre>{result}</pre>;
  if (result && typeof result === "object") {
    if ("perfectCode" in result && typeof result.perfectCode === "string") {
      return (
        <>
          <p>{"explanation" in result && String(result.explanation)}</p>
          <pre>{result.perfectCode}</pre>
        </>
      );
    }
    if ("issues" in result && Array.isArray(result.issues)) {
      return (
        <div className="past-findings">
          <p>
            {issueCount(result.issues.length)}
            {"score" in result && typeof result.score === "number"
              ? " · Score " + result.score + "/100"
              : ""}
          </p>
          {result.issues.map((finding, i) => (
            <div key={i}>
              <strong>
                {finding.severity} · Line {finding.line} · {finding.title}
              </strong>
              <p>{finding.detail}</p>
            </div>
          ))}
        </div>
      );
    }
  }
  return <pre>{JSON.stringify(result, null, 2)}</pre>;
}

function Comparison({
  first,
  second,
  close,
}: {
  first: Entry;
  second: Entry;
  close: () => void;
}) {
  const diff = diffLines(first.code, second.code, { timeout: 250 });
  return (
    <section className="sheet comparison">
      <div className="ledger-head">
        <h2>Compare versions</h2>
        <button className="icon" title="Close comparison" onClick={close}>
          <X />
        </button>
      </div>
      <div className="compare-grid">
        {[first, second].map((e, i) => (
          <div key={e.id}>
            <small>
              {i ? "After" : "Before"} · {when(e.time)}
            </small>
            <strong>{entryLabel(e)}</strong>
            <span>
              Score {e.scored?.score ?? "—"} · Issues{" "}
              {e.report?.issues.length ?? "—"} · High{" "}
              {e.report?.issues.filter((i) => i.severity === "High").length ??
                "—"}
            </span>
          </div>
        ))}
      </div>
      {!diff ? (
        <p>Comparison took too long. Export the versions for a local diff.</p>
      ) : first.code === second.code ? (
        <p>These submissions have identical source.</p>
      ) : (
        <pre>
          {diff.map((chunk, i) => (
            <span
              key={i}
              className={chunk.added ? "added" : chunk.removed ? "removed" : ""}
            >
              {chunk.value.replace(
                /^.+/gm,
                (s) => (chunk.added ? "+ " : chunk.removed ? "− " : "  ") + s,
              )}
            </span>
          ))}
        </pre>
      )}
    </section>
  );
}

export default function HistoryView({
  entries,
  ready,
  open,
  pin,
  remove,
  download,
  start,
}: Props) {
  const [query, setQuery] = useState("");
  const [ext, setExt] = useState("");
  const [status, setStatus] = useState("");
  const [expanded, setExpanded] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [limit, setLimit] = useState(20);
  const [confirm, setConfirm] = useState("");
  const search = query.trim().toLowerCase();
  const rows = entries.filter(
    (e) =>
      (!ext || ext === e.ext) &&
      (!status ||
        (status === "starred"
          ? e.pinned
          : status === "reviewed"
            ? !!e.report
            : !e.report)) &&
      (!search ||
        [
          e.name,
          e.code,
          e.origin,
          languages[e.ext],
          ...(e.report?.issues.map((i) => i.title + " " + i.detail) ?? []),
        ].some((s) => s.toLowerCase().includes(search))),
  );
  const selected = selection
    .map((id) => entries.find((row) => row.id === id))
    .filter((e): e is Entry => !!e);
  const exportJson = (file: string, data: unknown) =>
    download(file + ".json", JSON.stringify(data, null, 2));
  return (
    <div className="ledger">
      <div className="ledger-title">
        <div>
          <h1>History</h1>
          <p>Source, results and generated files saved in this browser</p>
        </div>
        <button
          className="btn"
          disabled={!rows.length}
          onClick={() => exportJson("codeguardian-history", rows)}
        >
          <Download />
          Export results ({rows.length})
        </button>
      </div>
      <div className="history-filters">
        <label>
          <Search />
          <input
            aria-label="Search history"
            placeholder="Search filenames, code or findings"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter language"
          value={ext}
          onChange={(e) => setExt(e.target.value)}
        >
          <option value="">All languages</option>
          {Object.entries(languages).map(([key, v]) => (
            <option key={key} value={key}>
              {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All entries</option>
          <option value="starred">Bookmarked</option>
          <option value="reviewed">Reviewed</option>
          <option value="draft">Drafts</option>
        </select>
      </div>
      <div className="compare-tip">
        <GitCompareArrows />
        Select two versions to compare · {selected.length}/2
        {!!selected.length && (
          <button className="ledger-link" onClick={() => setSelection([])}>
            Clear
          </button>
        )}
      </div>
      {selected.length === 2 && (
        <Comparison
          first={selected[0]}
          second={selected[1]}
          close={() => setSelection([])}
        />
      )}
      <section className="sheet archive">
        {rows.slice(0, limit).map((e) => {
          const checked = selected.includes(e);
          return (
            <article key={e.id}>
              <div className="history-item">
                <input
                  type="checkbox"
                  aria-label={"Compare " + entryLabel(e)}
                  checked={checked}
                  disabled={!checked && selected.length === 2}
                  onChange={() =>
                    setSelection(
                      checked
                        ? selection.filter((id) => id !== e.id)
                        : [...selected.map((item) => item.id), e.id],
                    )
                  }
                />
                <button className="history-name" onClick={() => open(e)}>
                  <b>{entryLabel(e)}</b>
                  <span>
                    {e.origin} · {languages[e.ext]} · {when(e.time)}
                  </span>
                </button>
                <div className="history-metrics">
                  <span>
                    {e.scored?.score != null
                      ? e.scored.score + "/100"
                      : e.report
                        ? "Local"
                        : "Draft"}
                  </span>
                  <span>
                    {e.report ? issueCount(e.report.issues.length) : "—"}
                  </span>
                </div>
                <button
                  title={e.pinned ? "Remove bookmark" : "Bookmark"}
                  className="icon"
                  aria-pressed={e.pinned}
                  onClick={() => pin(e)}
                >
                  <Bookmark fill={e.pinned ? "currentColor" : "none"} />
                </button>
                <button
                  className="icon"
                  title="Entry details"
                  aria-expanded={expanded === e.id}
                  onClick={() => {
                    setExpanded(expanded === e.id ? "" : e.id);
                    setConfirm("");
                  }}
                >
                  <ChevronDown />
                </button>
              </div>
              {expanded === e.id && (
                <div className="entry-details">
                  <div className="ledger-head">
                    <span>
                      {e.name} · {e.code.split("\n").length} lines ·{" "}
                      {new Date(e.time).toLocaleString()}
                    </span>
                    <button className="ledger-link" onClick={() => open(e)}>
                      <FileCode2 />
                      {e.report ? "Open report" : "Open in editor"}
                    </button>
                  </div>
                  <pre>{e.code}</pre>
                  {e.inserted != null && (
                    <details>
                      <summary>Inserted snippet</summary>
                      <pre>{e.inserted}</pre>
                    </details>
                  )}
                  {e.runs.map((run, i) => (
                    <details key={i}>
                      <summary>
                        {taskLabels[run.task] ?? run.task} · {when(run.time)}
                        {run.error ? " · Failed" : ""}
                      </summary>
                      <ActivityDetails run={run} />
                    </details>
                  ))}
                  <div className="ledger-actions">
                    <button
                      className="btn"
                      onClick={() => exportJson(e.name + ".history", e)}
                    >
                      <Download />
                      Export entry
                    </button>
                    {confirm === e.id ? (
                      <>
                        <button
                          className="btn danger"
                          onClick={() => {
                            setSelection(selection.filter((id) => id !== e.id));
                            remove(e.id);
                            setConfirm("");
                          }}
                        >
                          Confirm deletion
                        </button>
                        <button className="btn" onClick={() => setConfirm("")}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button className="btn" onClick={() => setConfirm(e.id)}>
                        <Trash2 />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {!rows.length && (
          <div className="start-hint">
            <span>
              {ready
                ? entries.length
                  ? "No entries match these filters."
                  : "Your pasted code and uploads will appear here."
                : "Loading history…"}
            </span>
            {!entries.length && (
              <button className="ledger-link" onClick={start}>
                New analysis
              </button>
            )}
          </div>
        )}
      </section>
      {rows.length > limit && (
        <button
          className="btn more-entries"
          onClick={() => setLimit(limit + 20)}
        >
          Show more
        </button>
      )}
      <p className="archive-note">
        Exports include source code.{" "}
        <a href="/history/archive">Previous Firebase archive ↗</a>
      </p>
    </div>
  );
}
