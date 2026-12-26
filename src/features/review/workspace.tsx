"use client";

import { useState, useRef, useEffect } from "react";
import { diffLines } from "diff";
import {
  CodeXml,
  FileCode2,
  History,
  Sun,
  Moon,
  BookOpen,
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
import Editor from "./editor";
import { languages, example, sample, type Report } from "./sample";
import "./workspace.css";

type Saved = {
  name: string;
  ext: string;
  code: string;
  report: Report;
  time: number;
};
type Fix = { perfectCode: string; explanation: string };
type Task =
  | "review"
  | "generate-perfect-code"
  | "generate-tests"
  | "generate-documentation";
const labels: Record<Task, string> = {
  review: "Reviewing code",
  "generate-perfect-code": "Generating and checking fixes",
  "generate-tests": "Writing tests",
  "generate-documentation": "Writing documentation",
};
const symbols = { High: CircleAlert, Medium: TriangleAlert, Low: Info };
const storage = "codeguardian:saved";
const demo = "order_utils.py";

function download(name: string, code: string) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

export default function Workspace() {
  const [code, setCode] = useState(example),
    [ext, setExt] = useState("py"),
    [name, setName] = useState(demo);
  const [report, setReport] = useState<Report | undefined>(sample),
    [fix, setFix] = useState<Fix>();
  const [jump, setJump] = useState<{ line: number }>(),
    [version, setVersion] = useState(0);
  const [filter, setFilter] = useState("All"),
    [tab, setTab] = useState("Issues");
  const [busy, setBusy] = useState<Task>(),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [dark, setDark] = useState(false),
    [wide, setWide] = useState(false);
  const [modal, setModal] = useState(""),
    [output, setOutput] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]),
    [diff, setDiff] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const revision = useRef(0),
    menu = useRef<HTMLDetailsElement>(null);
  const results = useRef<HTMLElement>(null);
  const issues = report?.issues || [];
  const nonempty = !!code.trim();
  const isLarge = new TextEncoder().encode(code).length > 32768;
  const active = !!busy || !nonempty || isLarge;
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(storage) || "[]"));
      setDark(localStorage.getItem("cg-theme") === "dark");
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
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !modal && !active) {
        e.preventDefault();
        void run("review");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  function reset(text: string, next?: Report) {
    revision.current++;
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
      if (!content.trim() || content.includes("\0")) throw Error();
      load(content, f.name, extension);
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
  function persist(next: Saved[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      setSaved(next);
      setToast("Saved reviews updated");
    } catch {
      setToast("Browser storage unavailable or full");
    }
  }
  async function run(task: Task) {
    if (active) return;
    setBusy(task);
    setError("");
    setWide(false);
    if (menu.current) menu.current.open = false;
    const id = revision.current;
    if (task === "review") {
      setReport(undefined);
      setFix(undefined);
      setTab("Issues");
      setFilter("All");
    }
    if (task === "generate-perfect-code") setTab("Fixed code");
    try {
      const findings =
        task === "generate-perfect-code"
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
        body: JSON.stringify({ code, language: ext, findings }),
      });
      const data = await res.json();
      if (id !== revision.current) return;
      if (!res.ok) throw Error(data.message);
      if (task === "review") setReport(data);
      else if (task === "generate-perfect-code") {
        if (!data.success || !data.perfectCode) throw Error(data.explanation);
        setFix(data);
        setDiff(false);
      } else {
        const result = task === "generate-tests" ? data.tests : data.readme;
        if (!result?.trim()) throw Error("No output received. Please retry.");
        setOutput(result);
        setModal(task === "generate-tests" ? "Unit tests" : "Documentation");
        return;
      }
      if (window.innerWidth < 850)
        results.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      if (id === revision.current)
        setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(undefined);
    }
  }
  const fullName = name.replace(/\.[^.]+$/, "." + ext);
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
      className={"cg" + (dark ? " night" : "")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void upload(e.dataTransfer.files[0]);
      }}
    >
      <header className="top">
        <div className="frame row">
          <div className="brand">
            <svg viewBox="0 0 36 40" aria-hidden="true">
              <path
                fill="currentColor"
                d="M18 1 34 7v12c0 9-9 17-16 20C10 35 2 28 2 19V7z"
              />
              <path
                stroke="white"
                fill="none"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m13 14-5 5 5 5m10-10 5 5-5 5M20 11l-4 16"
              />
            </svg>
            CodeGuardian
          </div>
          <nav className="row">
            <button
              className="selected"
              onClick={() => {
                setWide(false);
                setTab("Issues");
              }}
            >
              <CodeXml />
              Code review
            </button>
            <button onClick={() => setModal("Saved reviews")}>
              <History />
              Saved reviews
            </button>
          </nav>
          <span className="spacer" />
          <button className="quiet" onClick={() => setModal("Guide")}>
            <BookOpen />
            Guide
          </button>
          <span className="separator" />
          <button
            className="icon"
            title="Toggle theme"
            onClick={() => {
              setDark(!dark);
              try {
                localStorage.setItem("cg-theme", dark ? "light" : "dark");
              } catch {}
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main className="frame">
        <div className="intro row">
          <div>
            <h1>Code review</h1>
            <p>Find issues in your code and generate a corrected version.</p>
          </div>
          <span className="spacer" />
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
          <button className="btn" onClick={() => file.current?.click()}>
            <Upload />
            Upload file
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
                    reset(code);
                    setExt(e.target.value);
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
                  <button onClick={() => load(example, demo, "py", sample)}>
                    <RotateCcw />
                    Load sample
                  </button>
                  <button onClick={() => load("", "untitled." + ext, ext)}>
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
              onEdit={(v) => reset(v)}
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
                title="Save review in this browser"
                disabled={!report}
                onClick={() =>
                  report &&
                  persist([
                    { code, ext, name: fullName, time: Date.now(), report },
                    ...saved,
                  ])
                }
              >
                <Bookmark />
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
                    Local checks only. AI review was unavailable.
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
                            : issues.filter((i) => i.severity === s).length}
                        </button>
                      ))}
                    </div>
                    <div className="issue-list">
                      {issues.map((issue, index) => {
                        if (filter !== "All" && filter !== issue.severity)
                          return null;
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
                      {filter !== "All" &&
                        !issues.some((i) => i.severity === filter) && (
                          <p>No issues at this severity.</p>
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
                    Local checks and AI review passed
                  </strong>
                  <p>{fix.explanation}</p>
                  <p>Run your tests before using this version.</p>
                </div>
                <div className="row actions">
                  <button onClick={() => setDiff(!diff)}>
                    <GitCompareArrows />
                    {diff ? "Show code" : "Show changes"}
                  </button>
                  <span className="spacer" />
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
                        diffLines(code, fix.perfectCode, { timeout: 100 }) ?? [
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
                    onClick={() => load(fix.perfectCode, fullName, ext)}
                  >
                    Use in editor
                    <ArrowRight />
                  </button>
                </div>
              </>
            ) : (
              <div className="empty">
                <WandSparkles />
                Generate a revision to compare with the original.{generate}
              </div>
            )}
          </section>
        </div>
        <footer className="row">
          <span className="row">
            <Info />
            AI review sends code to external providers.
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
      </main>
      <dialog ref={dialog} onClose={() => setModal("")} aria-label={modal}>
        <div className="row">
          <h2>{modal}</h2>
          <span className="spacer" />
          <button className="icon" title="Close" onClick={() => setModal("")}>
            <X />
          </button>
        </div>
        {modal === "Guide" ? (
          <>
            <h3>Review a file</h3>
            <p>
              Paste code, drag a file into the workspace or upload up to 32 KiB
              of UTF-8 text. Select the language and press Ctrl or ⌘ + Enter.
              The sample includes illustrative findings. Click any issue to jump
              to its line.
            </p>
            <h3>Supported extensions</h3>
            <p>
              {Object.keys(languages)
                .map((x) => "." + x)
                .join(", ")}
            </p>
            <h3>Privacy and verification</h3>
            <p>
              Requests send source to Groq or SambaNova, including fallback.
              Remove secrets first. Local checks use Ruff, JSON parsing or
              Tree-sitter. Generated fixes go through a second review. Always
              run your own tests. The bookmark saves source and findings in this
              browser.
            </p>
          </>
        ) : modal === "Saved reviews" ? (
          <>
            <p>
              {saved.length
                ? "Stored in this browser."
                : "Bookmark a review to save it in this browser."}
            </p>
            {saved.map((s, i) => (
              <div className="saved row" key={s.time}>
                <button onClick={() => load(s.code, s.name, s.ext, s.report)}>
                  {s.name} · {s.report.issues.length} issues
                  <br />
                  {new Date(s.time).toLocaleString()}
                </button>
                <span className="spacer" />
                <button
                  title="Delete saved review"
                  onClick={() =>
                    persist(saved.filter((v) => v.time !== s.time))
                  }
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            <a href="/history">Open previous Firebase history ↗</a>
          </>
        ) : (
          <>
            <pre>{output}</pre>
            <button className="btn" onClick={() => copy(output)}>
              <Copy />
              Copy
            </button>
          </>
        )}
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
