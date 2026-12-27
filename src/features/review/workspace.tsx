"use client";

import { useState, useRef, useEffect } from "react";
import { diffLines, createTwoFilesPatch } from "diff";
import {
  Plus,
  ScanLine,
  FileDiff,
  Undo2,
  Sparkles,
  FileCode2,
  SearchCode,
  Upload,
  Play,
  Copy,
  Trash2,
  TriangleAlert,
  CircleAlert,
  Info,
  ArrowUpRight,
  Check,
  ArrowRight,
  Download,
  WandSparkles,
  ListChecks,
  GitCompareArrows,
  LoaderCircle,
  ChevronDown,
  Bookmark,
  RotateCcw,
  X,
  FlaskConical,
  FileText,
  Maximize2,
  Minimize2,
  Ellipsis,
  CheckCircle2,
  SquareTerminal,
} from "lucide-react";
import { FindingSearch, matchesFinding } from "./finding-search";
import Editor from "./editor";
import { unwrapSnippet } from "./source";
import { languages, example, sample, type Report } from "./sample";
import { ReportView } from "./report";
import { Navigation } from "./navigation";
import "./workspace.css";
import "./dashboard.css";

import { useReviewHistory, type Entry, type Fix } from "./history-store";
import Overview from "./overview";
import HistoryView from "./history-view";
import "./ledger.css";

type Task =
  | "security-analysis"
  | "review"
  | "quick-scan"
  | "local-cleanup"
  | "generate-perfect-code"
  | "generate-tests"
  | "generate-documentation";
const labels: Record<Task, string> = {
  review: "Reviewing code",
  "quick-scan": "Running local checks",
  "local-cleanup": "Preparing a cleanup preview",
  "security-analysis": "Reviewing security",
  "generate-perfect-code": "Generating and checking fixes",
  "generate-tests": "Writing tests",
  "generate-documentation": "Writing documentation",
};
const symbols = { High: CircleAlert, Medium: TriangleAlert, Low: Info };

const demo = "order_utils.py";

function download(name: string, code: string) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

export default function Workspace({
  startInEditor = false,
  startInHistory = false,
}: {
  startInEditor?: boolean;
  startInHistory?: boolean;
}) {
  const [section, setSection] = useState<"Dashboard" | "History" | "Review">(
    startInHistory ? "History" : startInEditor ? "Review" : "Dashboard",
  );
  const [dashboard, setDashboard] = useState(false);
  const history = useReviewHistory();
  function go(section: "Dashboard" | "History" | "Review") {
    setSection(section);
    window.scrollTo(0, 0);
  }
  const [compact, setCompact] = useState(false);
  const [preferDiff, setPreferDiff] = useState(false);
  const [code, setCode] = useState(""),
    [ext, setExt] = useState("py"),
    [name, setName] = useState("untitled.py");
  const [report, setReport] = useState<Report>(),
    [fix, setFix] = useState<Fix>();
  const [query, setQuery] = useState("");
  const [undo, setUndo] = useState<{
    source: string;
    entryId?: string;
    report?: Report;
    fix: Fix;
  }>();
  const [jump, setJump] = useState<{ line: number }>(),
    [version, setVersion] = useState(0);
  const [filter, setFilter] = useState("All"),
    [tab, setTab] = useState("Issues");
  const [busy, setBusy] = useState<Task>(),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [dark, setDark] = useState(true),
    [wide, setWide] = useState(false);
  const [modal, setModal] = useState(""),
    [output, setOutput] = useState("");
  const [diff, setDiff] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const revision = useRef(0),
    menu = useRef<HTMLDetailsElement>(null);
  const results = useRef<HTMLElement>(null);
  const issues = report?.issues || [];
  const visible = issues.filter((i) => matchesFinding(i, filter, query));
  const nonempty = !!code.trim();
  const isLarge = new TextEncoder().encode(code).length > 32768;
  const active = !!busy || !nonempty || isLarge;
  useEffect(() => {
    try {
      setDark(localStorage.getItem("cg-theme") !== "light");
      setPreferDiff(localStorage.getItem("cg-diff") === "true");
    } catch {
      setError("Browser storage is unavailable.");
    }
    function close(e: MouseEvent) {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false;
    }
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(""), 2200);
      return () => clearTimeout(id);
    }
  }, [toast]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setWide(false);
        if (menu.current) menu.current.open = false;
      }
      if (
        e.key === "Enter" &&
        (e.ctrlKey || e.metaKey) &&
        !modal &&
        !active &&
        section === "Review" &&
        !dashboard &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        void run("review");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  function reset(text: string, next?: Report) {
    history.activeId.current = undefined;
    revision.current++;
    setUndo(undefined);
    setQuery("");
    setCode(text);
    setError("");
    setReport(next);
    setFix(undefined);
    setTab("Issues");
    setFilter("All");
    setJump(undefined);
  }
  function load(
    text: string,
    filename: string,
    language: string,
    review?: Report,
  ) {
    go("Review");
    setDashboard(!!review);
    window.scrollTo(0, 0);
    reset(text, review);
    setExt(language);
    setName(filename);
    setVersion((v) => v + 1);
    setModal("");
    setWide(false);
    if (menu.current) menu.current.open = false;
  }
  async function upload(f?: File) {
    if (!f) return;
    const extension = f.name.split(".").pop()!.toLowerCase();
    if (!Object.hasOwn(languages, extension)) {
      setError("Unsupported extension. See Guide for accepted files.");
      return;
    }
    if (f.size > 32768) {
      setError("Choose a file of 32 KiB or less.");
      return;
    }
    try {
      const content = new TextDecoder("utf-8", { fatal: true })
        .decode(await f.arrayBuffer())
        .replace(/\r\n?/g, "\n");
      const source = unwrapSnippet(content, extension);
      if (!source.trim() || source.includes("\0")) throw Error();
      load(source, f.name, extension);
      history.capture(source, f.name, extension, "Upload");
    } catch {
      setError("Choose a nonempty UTF-8 source file.");
    }
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast("Copied to clipboard");
    } catch {
      setToast("Clipboard unavailable");
    }
  }
  function restore(row: Entry) {
    load(row.code, row.name, row.ext, row.report);
    history.activeId.current = row.id;
    setFix(row.fix);
    setDiff(row.fix?.stage === "cleanup" || preferDiff);
  }
  function pasted(text: string, inserted?: string) {
    reset(text);
    if (inserted === undefined || !text.trim()) return;
    const filename =
      inserted === text || name === demo ? "untitled." + ext : fullName;
    setName(filename);
    history.capture(
      text,
      filename,
      ext,
      "Paste",
      inserted !== text ? { inserted } : {},
    );
  }
  function ensureEntry(source: string) {
    return (
      history.activeId.current ??
      history.capture(
        source,
        fullName,
        ext,
        report?.sample ? "Sample" : "Editor",
        { report, fix },
      )
    );
  }
  async function run(task: Task) {
    if (active) return;
    const source = unwrapSnippet(code, ext);
    if (!source.trim()) {
      setError("Add source code inside the Markdown block.");
      return;
    }
    if (source !== code) {
      reset(source);
      setVersion((v) => v + 1);
    }
    const entryId = ensureEntry(source);
    const activity = { task, time: Date.now() };
    go("Review");
    setBusy(task);
    setError("");
    setWide(false);
    if (menu.current) menu.current.open = false;
    const id = revision.current;
    if (task === "review" || task === "quick-scan") {
      setDashboard(false);
      setQuery("");
      setTab("Issues");
      setFilter("All");
    }
    if (task === "generate-perfect-code" || task === "local-cleanup") {
      setDashboard(false);
      setTab("Fixed code");
      window.scrollTo(0, 0);
    }
    try {
      const findings =
        task === "generate-perfect-code" && source === code
          ? issues
              .slice(0, 80)
              .map((i) =>
                ("Line " + i.line + " " + i.title + " " + i.detail).slice(
                  0,
                  1000,
                ),
              )
          : undefined;
      const res = await fetch("/api/workspace/" + task, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: source, language: ext, findings }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.message);
      const stale = id !== revision.current;
      const record = (
        patch: Partial<Pick<Entry, "report" | "fix">>,
        result: unknown = data,
      ) => history.update(entryId, patch, { ...activity, result });
      if (task === "review" || task === "quick-scan") {
        if (!Array.isArray(data.issues) || typeof data.aiReviewed !== "boolean")
          throw Error("Incomplete review. Please retry.");
        const next: Report =
          report?.security && !report.sample
            ? { ...data, security: report.security }
            : data;
        record({ report: next, fix: undefined });
        if (stale) return;
        setFix(undefined);
        setReport(next);
        setDashboard(true);
        window.scrollTo(0, 0);
        return;
      } else if (task === "security-analysis") {
        if (
          !Array.isArray(data.vulnerabilities) ||
          !Number.isFinite(data.riskScore)
        )
          throw Error("Security review unavailable.");
        const next = report && { ...report, security: data };
        record({ report: next });
        if (!stale) setReport(next);
        return;
      } else if (task === "generate-perfect-code" || task === "local-cleanup") {
        if (
          !data.success ||
          !data.perfectCode ||
          !(task === "local-cleanup"
            ? data.stage === "cleanup"
            : ["reviewed", "syntax_only"].includes(data.stage))
        )
          throw Error(data.explanation || "No verified fix was returned.");
        record({ fix: data });
        if (stale) return;
        setFix(data);
        setDiff(task === "local-cleanup" || preferDiff);
      } else {
        const result = task === "generate-tests" ? data.tests : data.readme;
        if (!result?.trim()) throw Error("No output received. Please retry.");
        record({}, result);
        if (stale) return;
        setOutput(result);
        setModal(task === "generate-tests" ? "Unit tests" : "Documentation");
        return;
      }
      if (window.innerWidth <= 850)
        results.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      history.update(
        entryId,
        {},
        {
          ...activity,
          error: e instanceof Error ? e.message : "Request failed.",
        },
      );
      if (id === revision.current) {
        setError(e instanceof Error ? e.message : "Request failed.");
        window.scrollTo(0, 0);
      }
    } finally {
      setBusy(undefined);
    }
  }
  const fullName = name.replace(/\.[^.]+$/, "." + ext);
  function applyFix(fix: Fix) {
    if (fix.perfectCode === code) return;
    const entryId = history.activeId.current;
    load(fix.perfectCode, fullName, ext);
    setUndo({ source: code, report, fix, entryId });
    if (fix.localChecks) {
      const revisionReport: Report = {
        issues: fix.localChecks.after,
        aiReviewed: false,
        localOnly: true,
        appliedRevision: true,
      };
      setReport(revisionReport);
      history.capture(fix.perfectCode, fullName, ext, "Revision", {
        report: revisionReport,
      });
    }
  }
  function undoFix() {
    if (!undo) return;
    load(undo.source, fullName, ext);
    history.activeId.current = undo.entryId;
    setReport(undo.report);
    setFix(undo.fix);
    setToast("Original source restored");
  }
  function savePatch(fix: Fix) {
    // Restrict patch paths to one file in the current directory.
    const basename = fullName.replace(/[^a-zA-Z0-9_.-]/g, "_");
    const patch = createTwoFilesPatch(
      "a/" + basename,
      "b/" + basename,
      code,
      fix.perfectCode,
      undefined,
      undefined,
      { timeout: 500 },
    );
    if (patch) download(basename + ".patch", patch);
    else
      setError("Patch creation timed out. Download the revised file instead.");
  }
  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("cg-theme", dark ? "light" : "dark");
    } catch {}
  }
  function editor(line?: number) {
    go("Review");
    setDashboard(false);
    setWide(false);
    setTab("Issues");
    setJump(line ? { line } : undefined);
    window.scrollTo(0, 0);
  }
  function perfect() {
    go("Review");
    if (fix && fix.stage !== "cleanup") {
      setDashboard(false);
      setWide(false);
      setTab("Fixed code");
      window.scrollTo(0, 0);
    } else void run("generate-perfect-code");
  }
  const bookmarked = !!history.entries.find(
    (row) => row.id === history.activeId.current,
  )?.pinned;
  function save() {
    history.update(ensureEntry(code), { pinned: !bookmarked });
  }
  const start = () => load("", "untitled." + ext, ext);
  const generate = (
    <button
      className="btn primary grow-btn"
      disabled={active}
      onClick={() => run("generate-perfect-code")}
    >
      <WandSparkles />
      Generate fixed code
      <ArrowRight />
    </button>
  );
  return (
    <div
      className={"cg" + (dark ? " night" : "") + (compact ? " compact" : "")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void upload(e.dataTransfer.files[0]);
      }}
    >
      <Navigation
        section={section}
        overview={() => go("Dashboard")}
        history={() => go("History")}
        dashboard={dashboard}
        dark={dark}
        toggleTheme={toggleTheme}
        collapse={() => setCompact((v) => !v)}
        onReport={() => {
          go("Review");
          setDashboard(true);
          window.scrollTo(0, 0);
        }}
        onEditor={() => editor()}
        toolsDisabled={active || section !== "Review"}
        onFix={perfect}
        onDocs={() => run("generate-documentation")}
        onTests={() => run("generate-tests")}
        modal={setModal}
        canReview={!!report && section === "Review"}
        downloadReport={
          section === "Review" && report
            ? () =>
                download(
                  fullName + ".report.json",
                  JSON.stringify(
                    { name: fullName, language: languages[ext], ...report },
                    null,
                    2,
                  ),
                )
            : undefined
        }
      />
      <main className="frame">
        <input
          ref={file}
          type="file"
          hidden
          accept={Object.keys(languages)
            .map((e) => "." + e)
            .join(",")}
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {history.warning && (
          <p className="storage-warning" role="alert">
            {history.warning}
          </p>
        )}
        {section !== "Review" && error && (
          <div role="alert" className="alert row">
            {error}
            <button
              className="icon"
              title="Dismiss"
              onClick={() => setError("")}
            >
              <X />
            </button>
          </div>
        )}
        {section === "Dashboard" ? (
          <Overview
            entries={history.entries}
            ready={history.ready}
            open={restore}
            history={() => go("History")}
            start={start}
            upload={() => file.current?.click()}
            sample={() => load(example, demo, "py", sample)}
          />
        ) : section === "History" ? (
          <HistoryView
            entries={history.entries}
            ready={history.ready}
            open={restore}
            pin={(e) => history.update(e.id, { pinned: !e.pinned })}
            remove={history.remove}
            download={download}
            start={start}
          />
        ) : (
          <>
            <div className="intro row">
              <div className="heading">
                <h1>{dashboard ? "Analysis report" : "Deep Analyzer"}</h1>
                {dashboard ? (
                  <div className="meta">
                    <FileCode2 />
                    <span>{fullName}</span>
                    <i />
                    {languages[ext]}
                    {report && (
                      <>
                        <i />
                        <span className="sample">
                          {report.sample
                            ? "Sample report"
                            : report.aiReviewed
                              ? "AI + local checks"
                              : "Local checks only"}
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <p>Pastes and uploads are saved in this browser’s history.</p>
                )}
              </div>
              <span className="spacer" />
              {dashboard ? (
                <div className="intro-actions row">
                  {report && (
                    <button
                      className="btn save"
                      title={
                        bookmarked ? "Remove bookmark" : "Bookmark this review"
                      }
                      onClick={save}
                    >
                      <Bookmark fill={bookmarked ? "currentColor" : "none"} />
                    </button>
                  )}
                  <button
                    className="btn"
                    onClick={() => load("", "untitled." + ext, ext)}
                  >
                    <Plus />
                    New analysis
                  </button>
                  {report ? (
                    <button
                      className="btn primary"
                      disabled={active}
                      onClick={perfect}
                    >
                      <Sparkles />
                      {fix && fix.stage !== "cleanup"
                        ? "View fixed code"
                        : "Perfect Code"}
                    </button>
                  ) : (
                    <button
                      className="btn primary"
                      disabled={active}
                      onClick={() => run("review")}
                    >
                      <Play />
                      Analyze code
                    </button>
                  )}
                </div>
              ) : (
                <div className="intro-actions editor-tools row">
                  <button
                    className="btn upload-action"
                    title="Upload file"
                    aria-label="Upload file"
                    onClick={() => file.current?.click()}
                  >
                    <Upload />
                    <span>Upload file</span>
                  </button>
                  <button
                    className="btn"
                    disabled={active}
                    onClick={() => run("quick-scan")}
                    title="Run server checks without sending source to AI providers"
                  >
                    <ScanLine />
                    Quick scan
                  </button>
                  <button
                    className="btn primary"
                    disabled={active}
                    onClick={() => run("review")}
                  >
                    <Play fill="currentColor" />
                    {busy === "review" ? "Analyzing…" : "Analyze code"}
                  </button>
                </div>
              )}
            </div>
            {undo && (
              <div className="change-notice" role="status">
                <Check />
                Changes applied to the editor
                <button onClick={undoFix} disabled={!!busy}>
                  <Undo2 />
                  Undo changes
                </button>
              </div>
            )}
            {(error || isLarge) && (
              <div className="alert row" role="alert">
                <CircleAlert />
                {isLarge ? "Code exceeds the 32 KiB limit." : error}
                <span className="spacer" />
                {!isLarge && (
                  <button title="Dismiss" onClick={() => setError("")}>
                    <X />
                  </button>
                )}
              </div>
            )}
            {dashboard ? (
              report ? (
                <ReportView
                  report={report}
                  name={fullName}
                  lines={code.split("\n").length}
                  viewSource={editor}
                  security={() => run("security-analysis")}
                  retryReview={() => run("review")}
                  cleanup={() => run("local-cleanup")}
                  pending={busy === "security-analysis"}
                  busy={!!busy}
                />
              ) : (
                <section className="sheet empty no-report">
                  {busy ? (
                    <>
                      <LoaderCircle className="animate-spin" />
                      {labels[busy]}…
                    </>
                  ) : (
                    <>
                      <SearchCode />
                      <h2>No current analysis</h2>
                      <p>
                        {nonempty
                          ? "Analyze the edited file to get updated scores."
                          : "Add a source file in the analyzer to create a report."}
                      </p>
                      <button className="btn" onClick={() => editor()}>
                        Open analyzer
                      </button>
                    </>
                  )}
                </section>
              )
            ) : (
              <div className={"panels" + (wide ? " wide" : "")}>
                <section className="panel source">
                  <div className="bar row">
                    <FileCode2 className="blue" />
                    <strong className="filename">{fullName}</strong>
                    {report?.sample && <span className="pill">Sample</span>}
                    <span className="spacer" />
                    <label className="language">
                      <select
                        aria-label="Language"
                        value={ext}
                        onChange={(e) => {
                          const entry = history.activeId.current;
                          const next = e.target.value;
                          reset(code);
                          if (entry && !report && !fix) {
                            history.activeId.current = entry;
                            history.update(entry, {
                              ext: next,
                              name: fullName.replace(/\.[^.]+$/, "." + next),
                            });
                          }
                          setExt(next);
                        }}
                      >
                        {Object.entries(languages).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <ChevronDown />
                    </label>
                    <span className="separator" />
                    <button
                      className="icon"
                      title="Copy source"
                      onClick={() => copy(code)}
                    >
                      <Copy />
                    </button>
                    <button
                      className="icon expand"
                      title="Toggle full width"
                      onClick={() => setWide(!wide)}
                    >
                      {wide ? <Minimize2 /> : <Maximize2 />}
                    </button>
                    <details ref={menu}>
                      <summary title="Editor actions">
                        <Ellipsis />
                      </summary>
                      <div className="menu">
                        <button
                          onClick={() => load(example, demo, "py", sample)}
                        >
                          <RotateCcw />
                          Load sample
                        </button>
                        <button
                          onClick={() => load("", "untitled." + ext, ext)}
                        >
                          <Trash2 />
                          Clear editor
                        </button>
                      </div>
                    </details>
                  </div>
                  <Editor
                    key={version}
                    initial={code}
                    ext={ext}
                    issues={issues}
                    jump={jump}
                    onEdit={pasted}
                  />
                  <div className="status row">
                    <span>{code.split("\n").length} lines</span>
                    <span>{code.length} characters</span>
                    <span className="spacer" />
                    <span>UTF-8</span>
                  </div>
                </section>
                <section className="panel findings" ref={results}>
                  <div className="bar row tabs">
                    <button
                      className={tab === "Issues" ? "selected" : ""}
                      onClick={() => setTab("Issues")}
                    >
                      <ListChecks />
                      Issues{report && <b>{issues.length}</b>}
                    </button>
                    <button
                      className={tab === "Fixed code" ? "selected" : ""}
                      onClick={() => setTab("Fixed code")}
                    >
                      <GitCompareArrows />
                      Fixed code
                    </button>
                    <span className="spacer" />
                    <button
                      className="icon"
                      title={
                        bookmarked ? "Remove bookmark" : "Bookmark this review"
                      }
                      disabled={!report}
                      onClick={save}
                    >
                      <Bookmark fill={bookmarked ? "currentColor" : "none"} />
                    </button>
                  </div>
                  {busy ? (
                    <div className="empty" role="status">
                      <LoaderCircle className="animate-spin" />
                      {labels[busy]}…
                    </div>
                  ) : tab === "Issues" ? (
                    <>
                      {report && !report.aiReviewed && !report.sample && (
                        <div className="alert">
                          {report.localOnly
                            ? "Local checks only. Analyze code for AI review."
                            : report.aiWarning || "AI review was unavailable."}
                        </div>
                      )}
                      {issues.length > 0 ? (
                        <>
                          <div className="filters row">
                            {["All", "High", "Medium", "Low"].map((s) => (
                              <button
                                key={s}
                                aria-pressed={filter === s}
                                className={s}
                                onClick={() => setFilter(s)}
                              >
                                {s !== "All" && <i />}
                                {s}{" "}
                                {s === "All"
                                  ? issues.length
                                  : issues.filter((i) => i.severity === s)
                                      .length}
                              </button>
                            ))}
                          </div>
                          <FindingSearch
                            query={query}
                            change={setQuery}
                            count={visible.length}
                            total={issues.length}
                          />
                          <div className="issue-list">
                            {visible.map((issue, index) => {
                              const Icon = symbols[issue.severity];
                              return (
                                <button
                                  key={index}
                                  className={"issue " + issue.severity}
                                  onClick={() => setJump({ line: issue.line })}
                                >
                                  <span className="row">
                                    <span className="severity">
                                      <Icon />
                                      {issue.severity}
                                    </span>
                                    <span className="line">
                                      Line {issue.line}
                                      <ArrowUpRight />
                                    </span>
                                  </span>
                                  <strong>{issue.title}</strong>
                                  <span className="detail">{issue.detail}</span>
                                </button>
                              );
                            })}
                            {!visible.length && (
                              <p>No matches. Try another search or severity.</p>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="empty">
                          {report ? <CheckCircle2 /> : <SquareTerminal />}
                          {report
                            ? "No issues found in completed checks."
                            : "Analyze your code to see issues here."}
                        </div>
                      )}
                      <div className="bottom">
                        {fix ? (
                          <button
                            className="btn primary grow-btn"
                            onClick={() => setTab("Fixed code")}
                          >
                            View fixed code
                            <ArrowRight />
                          </button>
                        ) : (
                          generate
                        )}
                      </div>
                    </>
                  ) : fix ? (
                    <>
                      <div className="fixinfo">
                        <strong>
                          <Check />
                          {fix.stage === "cleanup"
                            ? "Python cleanup preview"
                            : fix.stage === "syntax_only"
                              ? "Python syntax fixed locally"
                              : "Syntax checks and AI review passed"}
                        </strong>
                        {fix.localChecks && (
                          <div className="check-summary">
                            <span>Local findings</span>
                            <b>{fix.localChecks.before}</b>
                            <ArrowRight />
                            <b>{fix.localChecks.after.length}</b>
                            {fix.localChecks.after.length > 0 && (
                              <details>
                                <summary>View remaining</summary>
                                {fix.localChecks.after.map((item, i) => (
                                  <p key={i}>
                                    Line {item.line} · {item.title}
                                  </p>
                                ))}
                              </details>
                            )}
                          </div>
                        )}
                        <p>{fix.explanation}</p>
                        {fix.stage === "syntax_only" && (
                          <>
                            <p>{fix.reason}</p>
                            <button
                              className="btn"
                              disabled={active}
                              onClick={() => run("generate-perfect-code")}
                            >
                              Retry AI review and fixes
                            </button>
                          </>
                        )}
                        <p>Run your tests before using this version.</p>
                      </div>
                      <div className="row actions">
                        <button onClick={() => setDiff(!diff)}>
                          <GitCompareArrows />
                          {diff ? "Show code" : "Show changes"}
                        </button>
                        <span className="spacer" />
                        <button
                          title="Download patch"
                          disabled={code === fix.perfectCode}
                          onClick={() => savePatch(fix)}
                        >
                          <FileDiff />
                          Patch
                        </button>
                        <button
                          title="Copy fixed code"
                          onClick={() => copy(fix.perfectCode)}
                        >
                          <Copy />
                        </button>
                        <button
                          title="Download fixed code"
                          onClick={() => download(fullName, fix.perfectCode)}
                        >
                          <Download />
                        </button>
                      </div>
                      <pre>
                        {diff
                          ? (
                              diffLines(code, fix.perfectCode, {
                                timeout: 100,
                              }) ?? [
                                {
                                  value: fix.perfectCode,
                                  added: false,
                                  removed: false,
                                },
                              ]
                            ).map((v, i) => (
                              <span
                                key={i}
                                className={
                                  v.added ? "added" : v.removed ? "removed" : ""
                                }
                              >
                                {v.value}
                              </span>
                            ))
                          : fix.perfectCode}
                      </pre>
                      <div className="bottom">
                        <button
                          className="btn primary grow-btn"
                          disabled={active || code === fix.perfectCode}
                          onClick={() => applyFix(fix)}
                        >
                          {code === fix.perfectCode
                            ? "No changes to apply"
                            : "Use in editor"}
                          <ArrowRight />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="empty">
                      <WandSparkles />
                      Generate a revision to compare with the original.
                      {generate}
                    </div>
                  )}
                </section>
              </div>
            )}
            <footer className="row">
              <span className="row">
                <Info />
                Quick scan skips AI. AI review sends code to providers.
              </span>
              <span className="spacer" />
              <button disabled={active} onClick={() => run("generate-tests")}>
                <FlaskConical />
                Generate tests
              </button>
              <button
                disabled={active}
                onClick={() => run("generate-documentation")}
              >
                <FileText />
                Generate docs
              </button>
            </footer>
          </>
        )}
      </main>
      <dialog ref={dialog} onClose={() => setModal("")} aria-label={modal}>
        <div className="row">
          <h2>{modal}</h2>
          <span className="spacer" />
          <button className="icon" title="Close" onClick={() => setModal("")}>
            <X />
          </button>
        </div>
        {modal === "Settings" ? (
          <>
            <label className="setting">
              Dark theme
              <input type="checkbox" checked={dark} onChange={toggleTheme} />
            </label>
            <label className="setting">
              Show changes first in Perfect Code
              <input
                type="checkbox"
                checked={preferDiff}
                onChange={() => {
                  setPreferDiff(!preferDiff);
                  try {
                    localStorage.setItem("cg-diff", String(!preferDiff));
                  } catch {}
                }}
              />
            </label>
            <p>Preferences apply to this browser.</p>
          </>
        ) : modal === "Guide" ? (
          <>
            <h3>Review a file</h3>
            <p>
              Paste code, drag a file into the workspace or upload up to 32 KiB
              of UTF-8 text. Select the language and press Ctrl or ⌘ + Enter.
              The sample includes illustrative findings and scores. Expand an
              issue and choose its line to open the editor. Use Perfect Code to
              generate a checked revision.
            </p>
            <h3>Supported extensions</h3>
            <p>
              {Object.keys(languages)
                .map((x) => "." + x)
                .join(", ")}
            </p>
            <h3>Privacy and verification</h3>
            <p>
              Quick scan runs on the backend without AI. Filter findings by text
              or enter #49 for line 49. Preview cleanup for eligible Python
              changes. Download a patch before applying a fix, or undo it before
              your next edit or file change. AI requests send source to Groq or
              SambaNova, including fallback. Remove secrets first. Local checks
              use Ruff, JSON parsing or Tree-sitter. Generated fixes go through
              a second review. Always run your own tests. Pastes and uploads are
              saved automatically in this browser. Use History to compare,
              export or delete versions. Bookmarks mark entries for easy
              filtering.
            </p>
          </>
        ) : (
          <>
            <pre>{output}</pre>
            <div className="row">
              <button className="btn" onClick={() => copy(output)}>
                <Copy />
                Copy
              </button>
              <span className="spacer" />
              <button
                className="btn"
                onClick={() =>
                  download(
                    modal === "Unit tests" ? "test_" + fullName : "README.md",
                    output,
                  )
                }
              >
                <Download />
                Download
              </button>
            </div>
          </>
        )}
        {toast && <p role="status">{toast}</p>}
      </dialog>
      {!modal && toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
