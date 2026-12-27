import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  CodeXml,
  Download,
  FileText,
  FlaskConical,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeft,
  SearchCode,
  Settings2,
  Sparkles,
  Sun,
  X,
} from "lucide-react";

type Props = {
  collapse: () => void;
  dashboard: boolean;
  section: "Dashboard" | "History" | "Review";
  overview: () => void;
  history: () => void;
  dark: boolean;
  toggleTheme: () => void;
  onReport: () => void;
  onEditor: () => void;
  toolsDisabled: boolean;
  onFix: () => void;
  onDocs: () => void;
  onTests: () => void;
  modal: (label: string) => void;
  downloadReport?: () => void;
  canReview: boolean;
};

export function Navigation(props: Props) {
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState<boolean>();
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    let mounted = true;
    async function status() {
      try {
        const response = await fetch("/api/workspace/status", {
          cache: "no-store",
        });
        if (mounted) setOnline(response.ok);
      } catch {
        if (mounted) setOnline(false);
      }
    }
    void status();
    const interval = setInterval(status, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          className="scrim"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={open ? "sidebar opened" : "sidebar"}
        onClick={() => setOpen(false)}
      >
        <div className="brand">
          <svg viewBox="0 0 36 40" aria-hidden="true">
            <defs>
              <linearGradient id="shield" x2=".85" y2="1">
                <stop stopColor="#d9caff" />
                <stop offset=".45" stopColor="#a78bff" />
                <stop offset="1" stopColor="#6e38ff" />
              </linearGradient>
            </defs>
            <path
              fill="url(#shield)"
              d="M18 1 34 7v12c0 9-9 17-16 20C10 35 2 28 2 19V7z"
            />
            <path
              fill="#201638"
              d="M18 5.2 30 9.8v9c0 6.9-6.5 13.1-12 16-6-3-12-9.4-12-16v-9z"
            />
            <path
              stroke="#f3efff"
              fill="none"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m14 15-4 4 4 4m8-8 4 4-4 4M19.5 13l-3 12"
            />
          </svg>
          CodeGuardian
          <button className="icon menu-toggle" title="Close menu">
            <X />
          </button>
        </div>
        <nav>
          <div className="nav-label">Workspace</div>
          <button
            aria-current={props.section === "Dashboard" ? "page" : undefined}
            onClick={props.overview}
          >
            <LayoutDashboard />
            Dashboard
          </button>
          <button
            aria-current={props.section === "Review" ? "page" : undefined}
            onClick={props.onEditor}
          >
            <SearchCode />
            Deep Analyzer
          </button>
          <button
            onClick={props.history}
            aria-current={props.section === "History" ? "page" : undefined}
          >
            <History />
            History
          </button>
          <div className="nav-label">Quick tools</div>
          <button disabled={props.toolsDisabled} onClick={props.onFix}>
            <Sparkles />
            Perfect Code
          </button>
          <button disabled={props.toolsDisabled} onClick={props.onTests}>
            <FlaskConical />
            Test generator
          </button>
          <button disabled={props.toolsDisabled} onClick={props.onDocs}>
            <FileText />
            Documentation
          </button>
        </nav>
        <div className="spacer" />
        <div className="nav-foot">
          <button onClick={() => props.modal("Guide")}>
            <BookOpen />
            Help & guide
          </button>
          <button onClick={() => props.modal("Settings")}>
            <Settings2 />
            Settings
          </button>
        </div>
        <div className="connection">
          <span className={online === undefined ? "" : online ? "on" : "off"} />
          {online === undefined
            ? "Checking API…"
            : online
              ? "Backend online"
              : "Backend offline"}
        </div>
      </aside>
      <div className="mast">
        <button
          className="icon menu-toggle"
          title="Open navigation"
          onClick={() => setOpen(true)}
        >
          <Menu />
        </button>
        <button
          className="icon collapse"
          title="Toggle sidebar"
          onClick={props.collapse}
        >
          <PanelLeft />
        </button>
        <span className="separator" />
        <span className="crumb">Workspace</span>
        <ChevronRight className="crumb" />
        <strong>
          {props.section === "Review"
            ? props.dashboard
              ? "Analysis report"
              : "Deep Analyzer"
            : props.section}
        </strong>
        <div className="spacer" />
        {props.section === "Review" && props.dashboard ? (
          <button className="mast-action" onClick={props.onEditor}>
            <CodeXml />
            View code
          </button>
        ) : (
          props.canReview && (
            <button className="mast-action" onClick={props.onReport}>
              <LayoutDashboard />
              View report
            </button>
          )
        )}
        {props.downloadReport && (
          <button
            className="icon"
            title="Download report as JSON"
            onClick={props.downloadReport}
          >
            <Download />
          </button>
        )}
        <span className="separator" />
        <button
          className="icon"
          title="Toggle theme"
          onClick={props.toggleTheme}
        >
          {props.dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </>
  );
}
