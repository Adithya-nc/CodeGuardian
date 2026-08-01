"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Background3D } from "@/components/layout/background-3d";
import { TiltCard } from "@/components/tilt-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BrainCircuit, ShieldAlert, Cpu,
  GitBranch, Network, SplitSquareHorizontal,
  FileJson, Database, FileCode2,
  Globe, Braces, Sparkles, Box,
  Workflow, Microscope, ArrowRight, Activity,
  Bug, GitMerge, FileText, Gauge, Zap, TestTube2
} from "lucide-react";

const toolsList = [
  {
    id: "code-generator",
    name: "AI Code Generator",
    icon: Sparkles,
    category: "code",
    description: "Generate complete production-ready projects, APIs, auth systems, CRUD modules, microservices, and more from a description.",
    badge: "New",
    badgeColor: "bg-primary/20 text-primary border-primary/30",
  },
  {
    id: "bug-fix",
    name: "AI Bug Fix Engine",
    icon: Bug,
    category: "code",
    description: "Paste broken code + the error message. Get an instant root cause analysis, diff view, and the fully fixed code.",
    badge: "Hot",
    badgeColor: "bg-orange-500/20 text-orange-400 border-orange-400/30",
  },
  {
    id: "repo-analyzer",
    name: "Repository Analyzer",
    icon: GitBranch,
    category: "architecture",
    description: "Enter any public GitHub or GitLab URL for a full AI-powered audit: quality score, security vulns, and architecture analysis.",
  },
  {
    id: "dependency-scanner",
    name: "Dependency Risk Scanner",
    icon: Database,
    category: "security",
    description: "Paste your package.json, requirements.txt, or go.mod for a comprehensive CVE risk assessment of every dependency.",
  },
  {
    id: "diagram-generator",
    name: "Architecture Diagram Generator",
    icon: Network,
    category: "architecture",
    description: "Generate live Mermaid.js diagrams (flowchart, sequence, class, ER) from your code automatically.",
  },
  {
    id: "docs-generator",
    name: "AI Documentation Generator",
    icon: FileText,
    category: "code",
    description: "Generate comprehensive documentation: JSDoc comments, README.md, and OpenAPI specs from your source code.",
  },
  {
    id: "quality-scorer",
    name: "Code Quality Scorer",
    icon: Gauge,
    category: "performance",
    description: "Get a multi-dimensional quality score across 6 dimensions: Maintainability, Reliability, Security, Performance, Readability, and Testability.",
  },
  {
    id: "smart-refactor",
    name: "Smart Refactoring Assistant",
    icon: Braces,
    category: "code",
    description: "Context-aware refactoring powered by LLM. Specify your goal and get SOLID-principle-aligned, idiomatic, production-ready code.",
  },
  {
    id: "test-generator",
    name: "AI Test Generator",
    icon: TestTube2,
    category: "code",
    description: "Generate comprehensive test suites: unit tests, integration tests, edge cases, and mocks in Jest, Vitest, or Pytest.",
  },
  {
    id: "performance-profiler",
    name: "Performance Profiler",
    icon: Activity,
    category: "performance",
    description: "Identify bottlenecks, memory inefficiencies, and performance anti-patterns with actionable optimization suggestions.",
  },
  {
    id: "owasp-scan",
    name: "OWASP Vulnerability Scan",
    icon: ShieldAlert,
    category: "security",
    description: "Deep security scan for OWASP Top 10 vulnerabilities, CWE classifications, and hardcoded secrets.",
  },
  {
    id: "big-o",
    name: "Big-O Complexity Analyzer",
    icon: Microscope,
    category: "performance",
    description: "Precise mathematical complexity analysis of your algorithms: time, space, and detailed step-by-step explanation.",
  },
  {
    id: "cicd-generator",
    name: "CI/CD Pipeline Generator",
    icon: Workflow,
    category: "ops",
    description: "Generate production-ready GitHub Actions, GitLab CI, Jenkins, or CircleCI pipeline YAML with caching and deployment steps.",
  },
  {
    id: "guardian-chat",
    name: "Guardian AI Chat",
    icon: BrainCircuit,
    category: "code",
    description: "Interactive conversation with the AI analysis engine. Ask anything about your code, architecture, or best practices.",
  },
];

const categories = [
  { value: "all", label: "All Tools" },
  { value: "code", label: "Code & Logic" },
  { value: "performance", label: "Performance" },
  { value: "architecture", label: "Architecture" },
  { value: "ops", label: "DevOps" },
  { value: "security", label: "Security" },
];

export default function ToolsArmory() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const router = useRouter();

  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('cg_recent_tools');
      if (stored) setRecentToolIds(JSON.parse(stored));
    } catch {}
  }, []);

  const navigateToTool = (toolId: string) => {
    // Track recency in localStorage
    try {
      const updated = [toolId, ...recentToolIds.filter(id => id !== toolId)].slice(0, 4);
      localStorage.setItem('cg_recent_tools', JSON.stringify(updated));
      setRecentToolIds(updated);
    } catch {}
    router.push(`/tools/${toolId}`);
  };

  const recentTools = recentToolIds
    .map(id => toolsList.find(t => t.id === id))
    .filter(Boolean) as typeof toolsList;

  const filteredTools = toolsList.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(search.toLowerCase()) ||
      tool.description.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeCategory === "all" || tool.category === activeCategory;
    return matchesSearch && matchesTab;
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 20 },
    show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
  };

  return (
    <div className="relative flex-1 w-full min-h-screen">
      <Background3D />

      <main className="relative z-10 w-full h-full pt-16 pb-32 px-4 md:px-8 max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-3 w-3 items-center justify-center rounded-full bg-primary/20">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            </div>
            <span className="text-xs font-bold tracking-widest text-primary uppercase">
              {toolsList.length} Operational Tools
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold font-headline tracking-tight">
            The <span className="text-primary">Armory</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            {toolsList.length} specialized, fully-functional AI tools for deep analysis, optimization, generation, and security.
          </p>

          <div className="flex flex-col md:flex-row gap-4 pt-4">
            <Input
              placeholder="Search tools..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs h-11 bg-background/50 backdrop-blur-xl border-border/50"
            />
            <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
              <TabsList className="bg-background/50 backdrop-blur-xl border border-border/50 h-11 p-1 flex-wrap gap-1 h-auto">
                {categories.map((cat) => (
                  <TabsTrigger key={cat.value} value={cat.value} className="h-9 px-4 text-sm">
                    {cat.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </motion.div>


        {/* Recently Used Section */}
        {recentTools.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Recently Used</p>
            <div className="flex gap-3 flex-wrap">
              {recentTools.map(tool => (
                <button
                  key={tool.id}
                  onClick={() => navigateToTool(tool.id)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-card/40 border border-border/50 hover:bg-card/70 hover:border-primary/30 transition-all text-sm font-medium"
                >
                  <tool.icon className="h-4 w-4 text-muted-foreground" />
                  {tool.name}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {filteredTools.map((tool) => (
            <motion.div key={tool.id} variants={itemVariants}>
              <TiltCard className="h-full">
                <Card
                  onClick={() => navigateToTool(tool.id)}
                  className="h-full bg-card/40 backdrop-blur-2xl border-white/10 shadow-xl hover:bg-card/60 transition-all group cursor-pointer overflow-hidden relative hover:border-primary/30 hover:shadow-primary/5"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute top-0 right-0 w-px h-full bg-gradient-to-b from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <CardHeader className="flex flex-row items-start justify-between pb-3">
                    <div className="p-3 bg-background/50 rounded-xl group-hover:bg-primary/20 transition-colors duration-300">
                      <tool.icon className="h-6 w-6 text-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <div className="flex items-center gap-2">
                      {tool.badge && (
                        <Badge variant="outline" className={`text-[10px] ${tool.badgeColor}`}>
                          {tool.badge}
                        </Badge>
                      )}
                      <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground bg-background/50 px-2 py-1 rounded-md">
                        {tool.category}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardTitle className="text-lg font-bold mb-2 group-hover:text-primary transition-colors duration-300">
                      {tool.name}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground leading-relaxed">{tool.description}</p>
                    <div className="mt-5 flex items-center text-sm font-semibold text-primary opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-[-8px] group-hover:translate-x-0">
                      Launch Workspace
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </TiltCard>
            </motion.div>
          ))}

          {filteredTools.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <p className="text-muted-foreground text-lg">No tools found matching &quot;{search}&quot;</p>
              <button onClick={() => setSearch("")} className="mt-3 text-primary text-sm hover:underline">
                Clear search
              </button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
