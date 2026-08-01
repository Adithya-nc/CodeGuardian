"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck, LayoutDashboard, SearchCode, Wrench, History,
  Github, Sparkles, Bug, GitBranch, ShieldAlert,
  ChevronRight, BrainCircuit, Terminal, Settings,
  PanelLeftClose, PanelLeftOpen, Menu, X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const navItems = [
  { name: "Dashboard",     href: "/dashboard", icon: LayoutDashboard },
  { name: "Deep Analyzer", href: "/analyzer",  icon: SearchCode },
  { name: "The Armory",    href: "/tools",     icon: Wrench },
  { name: "History",       href: "/history",   icon: History },
  { name: "Settings",      href: "/settings",  icon: Settings },
];

const quickTools = [
  { name: "Code Generator", href: "/tools/code-generator", icon: Sparkles,    color: "text-primary" },
  { name: "Bug Fix Engine",  href: "/tools/bug-fix",        icon: Bug,          color: "text-orange-400" },
  { name: "Repo Analyzer",   href: "/tools/repo-analyzer",  icon: GitBranch,    color: "text-blue-400" },
  { name: "OWASP Scan",      href: "/tools/owasp-scan",     icon: ShieldAlert,  color: "text-destructive" },
  { name: "AI Chat",         href: "/tools/guardian-chat",  icon: BrainCircuit, color: "text-purple-400" },
];

type SidebarInnerProps = {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClose?: () => void;
};

function SidebarInner({ collapsed, onToggleCollapse, onClose }: SidebarInnerProps) {
  const pathname = usePathname();
  const [showQuickTools, setShowQuickTools] = useState(true);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && href !== "/dashboard" && pathname.startsWith(href));

  return (
    <div className={cn(
      "flex h-full flex-col border-r border-border/50 bg-background/80 backdrop-blur-2xl transition-all duration-300",
      collapsed ? "w-[4rem]" : "w-64"
    )}>
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center px-3 border-b border-border/50">
        <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity group min-w-0">
          <div className="p-1.5 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors border border-primary/20 flex-shrink-0">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden"
              >
                <h1 className="font-headline text-lg font-bold tracking-tight leading-none whitespace-nowrap">CodeGuardian</h1>
                <p className="text-[10px] text-muted-foreground font-code whitespace-nowrap">v2.0 · AI Platform</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Link>

        {/* Collapse toggle (desktop only) */}
        <button
          onClick={onToggleCollapse}
          className={cn(
            "ml-auto p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all flex-shrink-0",
            onClose && "hidden"
          )}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>

        {/* Close (mobile sheet only) */}
        {onClose && (
          <button onClick={onClose} className="ml-auto p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Main Nav */}
      <nav className="flex-1 space-y-0.5 px-2 py-4 overflow-y-auto overflow-x-hidden">
        {!collapsed && (
          <p className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase px-2 mb-2">Navigation</p>
        )}
        {navItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              title={collapsed ? item.name : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 relative",
                collapsed ? "justify-center px-2" : "",
                active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              {active && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute inset-0 bg-primary/10 rounded-xl"
                  initial={false}
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <item.icon className={cn("h-4 w-4 relative z-10 flex-shrink-0 transition-transform duration-200", active ? "scale-110" : "group-hover:scale-110")} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative z-10 whitespace-nowrap"
                  >
                    {item.name}
                  </motion.span>
                )}
              </AnimatePresence>
              {active && !collapsed && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary animate-pulse relative z-10 flex-shrink-0" />
              )}
            </Link>
          );
        })}

        {/* Quick Tools Section */}
        {!collapsed && (
          <div className="mt-4">
            <button
              onClick={() => setShowQuickTools(!showQuickTools)}
              className="flex items-center justify-between w-full px-2 py-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase hover:text-foreground transition-colors"
            >
              Quick Tools
              <ChevronRight className={cn("h-3 w-3 transition-transform", showQuickTools && "rotate-90")} />
            </button>
            <AnimatePresence>
              {showQuickTools && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-1 space-y-0.5 overflow-hidden"
                >
                  {quickTools.map((tool) => {
                    const active = pathname === tool.href;
                    return (
                      <Link
                        key={tool.name}
                        href={tool.href}
                        onClick={onClose}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all",
                          active ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                        )}
                      >
                        <tool.icon className={cn("h-3.5 w-3.5 flex-shrink-0", tool.color)} />
                        {tool.name}
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className={cn("border-t border-border/50 p-2 space-y-1", collapsed && "flex flex-col items-center")}>
        {!collapsed && (
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all"
          >
            <Github className="h-4 w-4 flex-shrink-0" />
            GitHub Repo
          </a>
        )}
        <div className={cn(
          "flex items-center gap-3 px-3 py-2 text-[10px] font-code text-muted-foreground",
          collapsed && "justify-center px-1"
        )}>
          <Terminal className="h-3.5 w-3.5 flex-shrink-0" />
          {!collapsed && <span>Groq · Llama 3.3 70B</span>}
          <div className={cn("h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse flex-shrink-0", !collapsed && "ml-auto")} />
        </div>
      </div>
    </div>
  );
}

/* ── Desktop Sidebar ─────────────────────────────────────────────────────────── */
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={cn(
      "fixed inset-y-0 left-0 z-50 hidden md:flex flex-col transition-all duration-300",
      collapsed ? "w-[4rem]" : "w-64"
    )}>
      <SidebarInner collapsed={collapsed} onToggleCollapse={() => setCollapsed(v => !v)} />
    </aside>
  );
}

/* ── Mobile Nav Sheet ────────────────────────────────────────────────────────── */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-64 border-border/50">
        <SidebarInner collapsed={false} onToggleCollapse={() => {}} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

/* ── Sidebar Width Hook ──────────────────────────────────────────────────────── */
export { type SidebarInnerProps };
