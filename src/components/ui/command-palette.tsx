"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Command, Search, LayoutDashboard, SearchCode, Wrench, History,
  Sparkles, Bug, GitBranch, ShieldAlert, BrainCircuit, Settings,
  ArrowRight, Zap, FileCode2, Database, Network, Gauge, Braces,
  TestTube2, Activity, Microscope, Workflow, FileText, X, LucideIcon
} from "lucide-react";

type CommandItem = {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  color?: string;
  group: string;
  action: () => void;
  keywords?: string[];
};

export function CommandPalettePlaceholder() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const navigate = useCallback((href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  }, [router]);

  const COMMANDS: CommandItem[] = [
    // Navigation
    { id: "nav-dash",     label: "Dashboard",         description: "AI workspace overview",            icon: LayoutDashboard, group: "Navigation",  action: () => navigate("/dashboard"),             keywords: ["home", "overview"] },
    { id: "nav-analyze",  label: "Deep Analyzer",      description: "Analyze code with AI",             icon: SearchCode,      group: "Navigation",  action: () => navigate("/analyzer"),              keywords: ["scan", "code", "inspect"] },
    { id: "nav-tools",    label: "The Armory",         description: "Full toolkit of AI tools",         icon: Wrench,          group: "Navigation",  action: () => navigate("/tools"),                 keywords: ["tools", "armory"] },
    { id: "nav-history",  label: "Analysis History",   description: "Browse past analyses",             icon: History,         group: "Navigation",  action: () => navigate("/history"),               keywords: ["past", "logs", "audit"] },
    { id: "nav-settings", label: "Settings",           description: "Configure platform preferences",   icon: Settings,        group: "Navigation",  action: () => navigate("/settings"),              keywords: ["config", "preferences"] },
    // Tools
    { id: "tool-gen",     label: "AI Code Generator",  description: "Generate production-ready projects", icon: Sparkles,     color: "text-primary",     group: "Tools", action: () => navigate("/tools/code-generator"),     keywords: ["generate", "project", "create"] },
    { id: "tool-bug",     label: "AI Bug Fix Engine",   description: "Fix broken code with AI",           icon: Bug,          color: "text-orange-400",  group: "Tools", action: () => navigate("/tools/bug-fix"),             keywords: ["bug", "fix", "error", "debug"] },
    { id: "tool-repo",    label: "Repository Analyzer", description: "Full audit of GitHub/GitLab repos", icon: GitBranch,    color: "text-blue-400",    group: "Tools", action: () => navigate("/tools/repo-analyzer"),       keywords: ["github", "gitlab", "repo", "repository"] },
    { id: "tool-owasp",   label: "OWASP Scanner",       description: "Security vulnerability scan",       icon: ShieldAlert,  color: "text-destructive", group: "Tools", action: () => navigate("/tools/owasp-scan"),          keywords: ["security", "owasp", "cve", "vuln"] },
    { id: "tool-chat",    label: "Guardian AI Chat",    description: "Chat with AI about your code",     icon: BrainCircuit, color: "text-purple-400",  group: "Tools", action: () => navigate("/tools/guardian-chat"),       keywords: ["chat", "ai", "ask", "question"] },
    { id: "tool-deps",    label: "Dependency Scanner",  description: "CVE risk assessment of deps",      icon: Database,     color: "text-red-400",     group: "Tools", action: () => navigate("/tools/dependency-scanner"),  keywords: ["dependencies", "packages", "npm"] },
    { id: "tool-diagram", label: "Diagram Generator",   description: "Generate architecture diagrams",   icon: Network,      color: "text-cyan-400",    group: "Tools", action: () => navigate("/tools/diagram-generator"),   keywords: ["mermaid", "diagram", "architecture", "chart"] },
    { id: "tool-docs",    label: "Doc Generator",       description: "Generate JSDoc and README",        icon: FileText,     color: "text-green-400",   group: "Tools", action: () => navigate("/tools/docs-generator"),      keywords: ["docs", "documentation", "jsdoc", "readme"] },
    { id: "tool-quality", label: "Quality Scorer",      description: "6-dimension code quality scoring", icon: Gauge,        color: "text-yellow-400",  group: "Tools", action: () => navigate("/tools/quality-scorer"),      keywords: ["quality", "score", "metrics"] },
    { id: "tool-refactor",label: "Smart Refactoring",   description: "Context-aware refactoring",        icon: Braces,       color: "text-purple-400",  group: "Tools", action: () => navigate("/tools/smart-refactor"),      keywords: ["refactor", "clean", "improve"] },
    { id: "tool-tests",   label: "Test Generator",      description: "Generate comprehensive test suites", icon: TestTube2,  color: "text-emerald-400", group: "Tools", action: () => navigate("/tools/test-generator"),      keywords: ["test", "jest", "pytest", "unit"] },
    { id: "tool-perf",    label: "Performance Profiler", description: "Identify bottlenecks",            icon: Activity,     color: "text-pink-400",    group: "Tools", action: () => navigate("/tools/performance-profiler"), keywords: ["performance", "speed", "bottleneck", "optimize"] },
    { id: "tool-bigo",    label: "Big-O Analyzer",      description: "Algorithmic complexity analysis",  icon: Microscope,   color: "text-indigo-400",  group: "Tools", action: () => navigate("/tools/big-o"),               keywords: ["complexity", "bigo", "algorithm", "O(n)"] },
    { id: "tool-cicd",    label: "CI/CD Generator",     description: "Generate CI/CD pipelines",         icon: Workflow,     color: "text-teal-400",    group: "Tools", action: () => navigate("/tools/cicd-generator"),      keywords: ["ci", "cd", "pipeline", "github actions"] },
    // Quick Actions
    { id: "act-perfect",  label: "Generate Perfect Code", description: "Transform code with AI",        icon: Zap,          color: "text-primary",     group: "Actions", action: () => navigate("/perfect"),                 keywords: ["perfect", "improve", "transform"] },
  ];

  // Filtered results
  const filtered = query.trim()
    ? COMMANDS.filter(cmd => {
        const q = query.toLowerCase();
        return (
          cmd.label.toLowerCase().includes(q) ||
          (cmd.description || "").toLowerCase().includes(q) ||
          (cmd.keywords || []).some(k => k.includes(q))
        );
      })
    : COMMANDS;

  // Group results
  const groups = filtered.reduce<Record<string, CommandItem[]>>((acc, item) => {
    (acc[item.group] ||= []).push(item);
    return acc;
  }, {});

  // Flatten to track active index across groups
  const flatItems = Object.values(groups).flat();

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && flatItems[activeIndex]) {
      flatItems[activeIndex].action();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Palette */}
          <motion.div
            key="palette"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed left-1/2 top-[18vh] z-[101] -translate-x-1/2 w-full max-w-xl"
          >
            <div className="bg-background/95 border border-border/60 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl ring-1 ring-primary/10">

              {/* Search Input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border/50">
                <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                  placeholder="Search pages, tools, actions..."
                />
                <div className="flex items-center gap-1.5">
                  {query && (
                    <button
                      onClick={() => setQuery("")}
                      className="p-0.5 rounded hover:bg-muted transition-colors"
                    >
                      <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}
                  <kbd className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border/50 font-code">
                    ESC
                  </kbd>
                </div>
              </div>

              {/* Results */}
              <div className="max-h-[380px] overflow-y-auto p-2">
                {flatItems.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No results for <span className="text-foreground font-medium">"{query}"</span>
                  </div>
                ) : (
                  Object.entries(groups).map(([group, items]) => {
                    const groupStartIndex = flatItems.indexOf(items[0]);
                    return (
                      <div key={group} className="mb-2">
                        <p className="px-3 py-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                          {group}
                        </p>
                        {items.map((item, localIdx) => {
                          const globalIdx = groupStartIndex + localIdx;
                          const isActive = activeIndex === globalIdx;
                          const IconComp = item.icon;
                          return (
                            <button
                              key={item.id}
                              onClick={item.action}
                              onMouseEnter={() => setActiveIndex(globalIdx)}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-all duration-100 ${
                                isActive
                                  ? "bg-primary/10 text-foreground"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                              }`}
                            >
                              <div className={`p-1.5 rounded-lg flex-shrink-0 ${isActive ? "bg-primary/15" : "bg-muted"}`}>
                                <IconComp className={`h-3.5 w-3.5 ${item.color ?? (isActive ? "text-primary" : "text-muted-foreground")}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="font-medium text-sm block truncate">{item.label}</span>
                                {item.description && (
                                  <span className="text-[11px] text-muted-foreground truncate block">{item.description}</span>
                                )}
                              </div>
                              {isActive && (
                                <ArrowRight className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-border/50 text-[10px] text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><kbd className="font-code bg-muted px-1 rounded border border-border/50">↑↓</kbd> Navigate</span>
                  <span className="flex items-center gap-1"><kbd className="font-code bg-muted px-1 rounded border border-border/50">↵</kbd> Open</span>
                </div>
                <span className="flex items-center gap-1">
                  <Command className="h-2.5 w-2.5" /> K to toggle
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
