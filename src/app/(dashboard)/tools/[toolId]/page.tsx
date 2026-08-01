"use client";

import { useState, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import Editor from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft, Loader2, Sparkles, Copy, Download, CheckCircle2,
  XCircle, Bug, Code, FileText, ShieldAlert, Activity, Network,
  Database, Gauge, Braces, TestTube2, Workflow, BrainCircuit,
  Microscope, GitBranch, ChevronRight, Terminal, Send
} from "lucide-react";
import {
  generateProject, fixBugs, analyzeGithubRepo, scanDependencies,
  generateDiagram, generateDocs, scoreQuality, smartRefactor,
  generateTestsAdvanced, profilePerformance, analyzeSecurityVulnerabilities,
  analyzeComplexity, generateCICD, codeChat
} from "@/lib/api-client";
import { stacks, diagramTypes, cicdPlatforms, type ChatMessage } from "@/lib/types";

// ── Tool Config ────────────────────────────────────────────────────────────────
const TOOL_CONFIG: Record<string, { name: string; icon: React.ElementType; color: string; description: string }> = {
  "code-generator":     { name: "AI Code Generator",            icon: Sparkles,    color: "text-primary",    description: "Generate production-ready projects from a description." },
  "bug-fix":           { name: "AI Bug Fix Engine",             icon: Bug,         color: "text-orange-400", description: "Fix broken code with AI-powered root cause analysis." },
  "repo-analyzer":     { name: "Repository Analyzer",           icon: GitBranch,   color: "text-blue-400",   description: "Full AI audit of any GitHub or GitLab repository." },
  "dependency-scanner":{ name: "Dependency Risk Scanner",       icon: Database,    color: "text-red-400",    description: "CVE risk assessment for all your dependencies." },
  "diagram-generator": { name: "Architecture Diagram Generator",icon: Network,     color: "text-cyan-400",   description: "Generate Mermaid.js diagrams from code automatically." },
  "docs-generator":    { name: "AI Documentation Generator",    icon: FileText,    color: "text-green-400",  description: "Generate JSDoc, README, and OpenAPI documentation." },
  "quality-scorer":    { name: "Code Quality Scorer",           icon: Gauge,       color: "text-yellow-400", description: "Multi-dimensional code quality scoring across 6 dimensions." },
  "smart-refactor":    { name: "Smart Refactoring Assistant",   icon: Braces,      color: "text-purple-400", description: "Context-aware intelligent code refactoring." },
  "test-generator":    { name: "AI Test Generator",             icon: TestTube2,   color: "text-emerald-400",description: "Generate comprehensive test suites with edge cases." },
  "performance-profiler":{ name: "Performance Profiler",        icon: Activity,    color: "text-pink-400",   description: "Identify bottlenecks and optimization opportunities." },
  "owasp-scan":        { name: "OWASP Vulnerability Scan",      icon: ShieldAlert, color: "text-destructive",description: "Deep scan for OWASP Top 10 and CWE vulnerabilities." },
  "big-o":             { name: "Big-O Complexity Analyzer",     icon: Microscope,  color: "text-indigo-400", description: "Precise algorithmic complexity analysis." },
  "cicd-generator":    { name: "CI/CD Pipeline Generator",      icon: Workflow,    color: "text-teal-400",   description: "Generate production-ready CI/CD pipelines." },
  "guardian-chat":     { name: "Guardian AI Chat",              icon: BrainCircuit,color: "text-primary",    description: "Interactive AI conversation about your code." },
};

const DEFAULT_CODE = `// Paste your code here\nfunction example(arr: number[]) {\n  return arr.reduce((sum, n) => sum + n, 0);\n}`;

export default function ToolWorkspacePage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  const router = useRouter();
  const config = TOOL_CONFIG[toolId];

  // Common state
  const [code, setCode] = useState(DEFAULT_CODE);
  const [language, setLanguage] = useState("typescript");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  // Tool-specific state
  const [errorText, setErrorText] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [manifest, setManifest] = useState('{\n  "dependencies": {\n    "express": "^4.18.0",\n    "lodash": "^4.17.21"\n  }\n}');
  const [ecosystem, setEcosystem] = useState("npm");
  const [diagramType, setDiagramType] = useState("flowchart");
  const [docType, setDocType] = useState("all");
  const [refactorGoal, setRefactorGoal] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [projectStack, setProjectStack] = useState("nodejs-express");
  const [projectFeatures, setProjectFeatures] = useState<string[]>(["auth", "crud", "tests"]);
  const [cicdStack, setCicdStack] = useState("nodejs");
  const [cicdPlatform, setCicdPlatform] = useState("github-actions");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string>("");

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
  }, []);

  const runTool = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      let res: any;
      switch (toolId) {
        case "code-generator":
          res = await generateProject({ description: projectDesc, stack: projectStack, features: projectFeatures });
          break;
        case "bug-fix":
          if (!errorText.trim()) throw new Error("Please enter the error message.");
          res = await fixBugs(code, errorText, language);
          break;
        case "repo-analyzer":
          if (!repoUrl.trim()) throw new Error("Please enter a repository URL.");
          res = await analyzeGithubRepo(repoUrl, branch);
          break;
        case "dependency-scanner":
          res = await scanDependencies(manifest, ecosystem);
          break;
        case "diagram-generator":
          res = await generateDiagram(code, diagramType);
          break;
        case "docs-generator":
          res = await generateDocs(code, docType);
          break;
        case "quality-scorer":
          res = await scoreQuality(code);
          break;
        case "smart-refactor":
          res = await smartRefactor(code, refactorGoal);
          break;
        case "test-generator":
          res = await generateTestsAdvanced(code);
          break;
        case "performance-profiler":
          res = await profilePerformance(code);
          break;
        case "owasp-scan":
          res = await analyzeSecurityVulnerabilities(code);
          break;
        case "big-o":
          res = await analyzeComplexity(code);
          break;
        case "cicd-generator":
          res = await generateCICD(cicdStack, cicdPlatform);
          break;
        default:
          throw new Error("Unknown tool");
      }
      setResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setIsLoading(false);
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsChatLoading(true);
    try {
      const res = await codeChat(code, userMsg, "", chatMessages);
      setChatMessages(prev => [...prev, { role: "assistant", content: res.response }]);
    } catch (err: unknown) {
      setChatMessages(prev => [...prev, { role: "assistant", content: `Error: ${err instanceof Error ? err.message : "Failed to get response"}` }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  if (!config) {
    return (
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <XCircle className="h-16 w-16 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold">Tool Not Found</h1>
          <Button onClick={() => router.push("/tools")} variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Armory</Button>
        </div>
      </main>
    );
  }

  const Icon = config.icon as React.ComponentType<{ className?: string }>;

  const severityColor = (s: string) => {
    switch (s?.toLowerCase()) {
      case "critical": return "bg-red-500/20 text-red-400 border-red-400/30";
      case "high":     return "bg-orange-500/20 text-orange-400 border-orange-400/30";
      case "medium":   return "bg-yellow-500/20 text-yellow-400 border-yellow-400/30";
      case "low":      return "bg-sky-500/20 text-sky-400 border-sky-400/30";
      case "safe":     return "bg-green-500/20 text-green-400 border-green-400/30";
      default:         return "bg-secondary text-muted-foreground border-border";
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 p-4 md:p-6 flex flex-col max-h-screen overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-5 shrink-0">
        <Button variant="ghost" size="sm" onClick={() => router.push("/tools")} className="gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Armory
        </Button>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
        <div className="flex items-center gap-3">
          <div className="p-2 bg-card/60 rounded-lg border border-border/50">
            <Icon className={`h-5 w-5 ${config.color}`} />
          </div>
          <div>
            <h1 className="text-xl font-bold font-headline">{config.name}</h1>
            <p className="text-xs text-muted-foreground">{config.description}</p>
          </div>
        </div>
        <Badge variant="outline" className="ml-auto border-primary/30 text-primary bg-primary/5 hidden md:flex">
          Groq · Llama 3.3 70B
        </Badge>
      </div>

      {/* Chat UI — full-screen for guardian-chat */}
      {toolId === "guardian-chat" ? (
        <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">
          {/* Code context */}
          <div className="w-full lg:w-[420px] shrink-0 flex flex-col gap-3">
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2"><Code className="h-4 w-4" /> Code Context</CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-1 flex flex-col" style={{ height: "calc(100% - 56px)" }}>
                <div className="h-[300px] lg:h-full">
                  <Editor height="100%" language={language} theme="vs-dark" value={code} onChange={(v) => setCode(v || "")}
                    options={{ minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 12 }, scrollBeyondLastLine: false }} />
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Chat panel */}
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1 flex flex-col min-h-0">
              <CardHeader className="pb-3 border-b border-border/50 shrink-0">
                <CardTitle className="text-sm flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-primary" /> Guardian AI Chat
                  <div className="ml-auto flex h-2 w-2 rounded-full bg-primary animate-pulse" />
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                {chatMessages.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-center gap-3 text-muted-foreground py-8">
                    <BrainCircuit className="h-12 w-12 opacity-30" />
                    <p className="text-sm">Ask anything about your code.<br />The AI has full context of what&apos;s in the editor.</p>
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border/50 text-foreground"
                    }`}>
                      <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                    </div>
                  </motion.div>
                ))}
                {isChatLoading && (
                  <div className="flex gap-3">
                    <div className="bg-card border border-border/50 rounded-xl px-4 py-3 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Guardian is thinking...</span>
                    </div>
                  </div>
                )}
              </CardContent>
              <div className="p-4 border-t border-border/50 shrink-0 flex gap-2">
                <Input
                  placeholder="Ask about the code..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendChat()}
                  className="bg-background/50 border-border/50"
                />
                <Button onClick={sendChat} disabled={isChatLoading || !chatInput.trim()} size="icon">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        /* Standard 3-panel layout for all other tools */
        <div className="flex flex-col xl:flex-row gap-4 flex-1 min-h-0">
          
          {/* Panel 1: Input Configuration */}
          <div className="w-full xl:w-[300px] shrink-0 flex flex-col gap-3 overflow-y-auto">
            <Card className="bg-card/40 backdrop-blur-xl border-border/50">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm">Configuration</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                
                {/* Tool-specific inputs */}
                {toolId === "code-generator" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Stack</label>
                      <Select value={projectStack} onValueChange={setProjectStack}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {stacks.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Description</label>
                      <Textarea
                        placeholder="A REST API for a todo app with user authentication, CRUD operations, and PostgreSQL..."
                        value={projectDesc}
                        onChange={(e) => setProjectDesc(e.target.value)}
                        className="min-h-[100px] bg-background/50 border-border/50 text-sm resize-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Features</label>
                      <div className="flex flex-wrap gap-1.5">
                        {["auth", "crud", "tests", "docker", "swagger", "ci/cd", "readme", "env"].map(f => (
                          <button
                            key={f}
                            onClick={() => setProjectFeatures(prev => prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f])}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${
                              projectFeatures.includes(f)
                                ? "bg-primary/20 border-primary/50 text-primary"
                                : "bg-background/30 border-border/50 text-muted-foreground hover:border-border"
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {toolId === "bug-fix" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Language</label>
                      <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["typescript","javascript","python","go","rust","java"].map(l => (
                            <SelectItem key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Error Message</label>
                      <Textarea
                        placeholder="TypeError: Cannot read properties of undefined..."
                        value={errorText}
                        onChange={(e) => setErrorText(e.target.value)}
                        className="min-h-[100px] bg-background/50 border-border/50 text-sm font-code resize-none"
                      />
                    </div>
                  </div>
                )}

                {toolId === "repo-analyzer" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Repository URL</label>
                      <Input
                        placeholder="https://github.com/owner/repo"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        className="h-9 bg-background/50 border-border/50 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Branch</label>
                      <Input
                        placeholder="main"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="h-9 bg-background/50 border-border/50 text-sm"
                      />
                    </div>
                  </div>
                )}

                {toolId === "dependency-scanner" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Ecosystem</label>
                      <Select value={ecosystem} onValueChange={setEcosystem}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["npm","pip","go","maven","cargo"].map(e => (
                            <SelectItem key={e} value={e}>{e}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {toolId === "diagram-generator" && (
                  <div>
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Diagram Type</label>
                    <Select value={diagramType} onValueChange={setDiagramType}>
                      <SelectTrigger className="h-9 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {diagramTypes.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {toolId === "docs-generator" && (
                  <div>
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Documentation Type</label>
                    <Select value={docType} onValueChange={setDocType}>
                      <SelectTrigger className="h-9 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="jsdoc">JSDoc Only</SelectItem>
                        <SelectItem value="readme">README Only</SelectItem>
                        <SelectItem value="openapi">OpenAPI Spec</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {toolId === "smart-refactor" && (
                  <div>
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Refactoring Goal</label>
                    <Textarea
                      placeholder="Improve performance and apply SOLID principles..."
                      value={refactorGoal}
                      onChange={(e) => setRefactorGoal(e.target.value)}
                      className="min-h-[80px] bg-background/50 border-border/50 text-sm resize-none"
                    />
                  </div>
                )}

                {toolId === "cicd-generator" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Platform</label>
                      <Select value={cicdPlatform} onValueChange={setCicdPlatform}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {cicdPlatforms.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Stack</label>
                      <Input
                        placeholder="nodejs, python, go, java..."
                        value={cicdStack}
                        onChange={(e) => setCicdStack(e.target.value)}
                        className="h-9 bg-background/50 border-border/50 text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* Language selector for code-based tools */}
                {!["code-generator","repo-analyzer","dependency-scanner","cicd-generator","bug-fix"].includes(toolId) && (
                  <div>
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase block mb-1.5">Language</label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger className="h-9 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["typescript","javascript","python","go","rust","java","csharp"].map(l => (
                          <SelectItem key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-destructive">{error}</p>
                  </div>
                )}

                <Button
                  onClick={runTool}
                  disabled={isLoading}
                  className="w-full h-10 font-bold group relative overflow-hidden"
                >
                  {isLoading ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 text-accent group-hover:animate-spin" />
                      Run {config.name.split(" ").slice(-1)[0]}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Panel 2: Code Input (for code-based tools) */}
          {!["repo-analyzer","cicd-generator"].includes(toolId) && (
            <div className="flex-1 min-h-0 flex flex-col" style={{ minHeight: "400px" }}>
              {toolId === "dependency-scanner" ? (
                <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1 flex flex-col">
                  <CardHeader className="pb-3 border-b border-border/50 shrink-0">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Terminal className="h-4 w-4" /> Dependency Manifest
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 flex-1">
                    <Textarea
                      value={manifest}
                      onChange={(e) => setManifest(e.target.value)}
                      className="h-full min-h-[300px] font-code text-xs bg-background/50 border-0 rounded-none resize-none p-4"
                      placeholder={ecosystem === "npm" ? '{\n  "dependencies": {\n    "express": "^4.18.0"\n  }\n}' : "requests==2.28.0\nnumpy==1.23.0"}
                    />
                  </CardContent>
                </Card>
              ) : toolId === "code-generator" ? (
                <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1 flex flex-col items-center justify-center">
                  <div className="text-center p-8 space-y-4">
                    <Sparkles className="h-16 w-16 text-primary mx-auto opacity-50" />
                    <h3 className="text-lg font-bold">Ready to Generate</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Configure your stack and describe the project in the panel on the left, then click Run Generator.
                      The AI will create a complete, production-ready codebase.
                    </p>
                  </div>
                </Card>
              ) : (
                <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1 flex flex-col overflow-hidden">
                  <CardHeader className="pb-3 border-b border-border/50 shrink-0">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Terminal className="h-4 w-4" /> Code Input
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 flex-1" style={{ minHeight: "300px" }}>
                    <Editor
                      height="100%"
                      language={language}
                      theme="vs-dark"
                      value={code}
                      onChange={(v) => setCode(v || "")}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 13,
                        fontFamily: '"Fira Code", monospace',
                        fontLigatures: true,
                        lineHeight: 22,
                        padding: { top: 12 },
                        scrollBeyondLastLine: false,
                        wordWrap: "on",
                      }}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Panel 3: Output */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 flex-1 flex flex-col overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/50 shrink-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${config.color}`} /> Results
                  </CardTitle>
                  {result && (
                    <div className="flex gap-2">
                      <Button
                        variant="ghost" size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(result, null, 2))}
                        className="h-7 text-xs gap-1.5"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-4">
                <AnimatePresence mode="wait">
                  {isLoading && (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center h-full gap-4 py-12">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                      <p className="text-sm text-muted-foreground">AI is processing your request...</p>
                    </motion.div>
                  )}

                  {!isLoading && !result && !error && (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="flex flex-col items-center justify-center h-full gap-4 py-12 text-center text-muted-foreground">
                      <Icon className={`h-16 w-16 opacity-20 ${config.color}`} />
                      <div>
                        <p className="font-semibold">Output will appear here</p>
                        <p className="text-xs mt-1">Configure your input and click Run to begin</p>
                      </div>
                    </motion.div>
                  )}

                  {!isLoading && result && (
                    <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className="space-y-4">
                      <ToolResult toolId={toolId} result={result} onCopy={copyToClipboard} language={language} severityColor={severityColor} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </motion.main>
  );
}

// ── Tool-specific result renderers ─────────────────────────────────────────────
function ToolResult({ toolId, result, onCopy, language, severityColor }: {
  toolId: string; result: any; onCopy: (s: string) => void; language: string;
  severityColor: (s: string) => string;
}) {
  const [activeFile, setActiveFile] = useState(0);

  switch (toolId) {
    case "code-generator":
      return (
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-sm text-primary font-medium">{result.summary}</p>
          </div>
          <Tabs defaultValue={result.files?.[0]?.filename || "0"}>
            <TabsList className="flex-wrap gap-1 h-auto bg-background/50 p-1">
              {result.files?.slice(0,8).map((f: any, i: number) => (
                <TabsTrigger key={i} value={f.filename} className="text-xs h-7 px-2 max-w-[120px] truncate">
                  {f.filename.split("/").pop()}
                </TabsTrigger>
              ))}
            </TabsList>
            {result.files?.map((f: any, i: number) => (
              <TabsContent key={i} value={f.filename} className="mt-3">
                <div className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-code text-muted-foreground">{f.filename}</span>
                    <Button variant="ghost" size="sm" onClick={() => onCopy(f.content)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
                  </div>
                  <Editor height="280px" language={f.language || language} theme="vs-dark" value={f.content}
                    options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
                </div>
              </TabsContent>
            ))}
          </Tabs>
          {result.setupInstructions && (
            <div className="p-4 rounded-lg bg-background/50 border border-border/50">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Setup Instructions</h4>
              <pre className="text-xs text-foreground whitespace-pre-wrap font-code">{result.setupInstructions}</pre>
            </div>
          )}
        </div>
      );

    case "bug-fix":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-xs font-bold text-destructive uppercase tracking-wider mb-1">Root Cause</p>
              <p className="text-sm">{result.rootCause}</p>
            </div>
            {result.changes?.length > 0 && (
              <div className="p-3 rounded-lg bg-background/50 border border-border/50">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Changes Made</p>
                <ul className="space-y-1">
                  {result.changes.map((c: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Fixed Code</span>
              <Button variant="ghost" size="sm" onClick={() => onCopy(result.fixedCode)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
            </div>
            <Editor height="260px" language={language} theme="vs-dark" value={result.fixedCode}
              options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
          </div>
          <div className="p-3 rounded-lg bg-background/50 border border-border/50">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Explanation</p>
            <p className="text-sm text-muted-foreground">{result.explanation}</p>
          </div>
        </div>
      );

    case "repo-analyzer":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border/50 text-center">
              <div className="text-3xl font-bold text-primary">{result.score}</div>
              <div className="text-xs text-muted-foreground mt-1">Quality Score</div>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border/50 text-center">
              <div className="text-3xl font-bold">{result.fileCount}</div>
              <div className="text-xs text-muted-foreground mt-1">Files Analyzed</div>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border/50 text-center">
              <div className="text-3xl font-bold text-destructive">{result.securityVulnerabilities?.length || 0}</div>
              <div className="text-xs text-muted-foreground mt-1">Vulnerabilities</div>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-background/50 border border-border/50">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Architecture</p>
            <p className="text-sm">{result.architectureSummary}</p>
          </div>
          {result.recommendations?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Recommendations</p>
              {result.recommendations.map((r: string, i: number) => (
                <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-background/50 border border-border/50 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                  {r}
                </div>
              ))}
            </div>
          )}
          {result.issues?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Issues</p>
              {result.issues.map((issue: any, i: number) => (
                <div key={i} className={`p-2.5 rounded-lg border text-sm ${severityColor(issue.severity)}`}>
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    <Badge variant="outline" className={`text-[10px] ${severityColor(issue.severity)}`}>{issue.severity}</Badge>
                    {issue.title}
                  </div>
                  <p className="text-xs opacity-80">{issue.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case "dependency-scanner":
      return (
        <div className="space-y-3">
          <div className={`p-3 rounded-lg border ${severityColor(result.overallRisk)}`}>
            <p className="text-xs font-bold uppercase tracking-wider mb-1">Overall Risk: {result.overallRisk?.toUpperCase()}</p>
            <p className="text-sm">{result.summary}</p>
          </div>
          {result.dependencies?.map((dep: any, i: number) => (
            <div key={i} className="p-3 rounded-lg bg-background/50 border border-border/50">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold font-code">{dep.name}@{dep.version}</span>
                <Badge variant="outline" className={`text-[10px] ${severityColor(dep.risk)}`}>{dep.risk}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{dep.reason}</p>
              {dep.cve && <p className="text-xs text-destructive mt-1 font-code">{dep.cve}</p>}
              <p className="text-xs text-primary mt-1">→ {dep.recommendation}</p>
            </div>
          ))}
        </div>
      );

    case "diagram-generator":
      return (
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-sm text-primary">{result.description}</p>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Mermaid Source</span>
              <Button variant="ghost" size="sm" onClick={() => onCopy(result.mermaid)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
            </div>
            <pre className="p-4 rounded-lg bg-background/50 border border-border/50 text-xs font-code whitespace-pre-wrap overflow-x-auto">
              {result.mermaid}
            </pre>
          </div>
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
            💡 Copy the Mermaid code above and paste it into <a href="https://mermaid.live" target="_blank" rel="noopener noreferrer" className="underline">mermaid.live</a> to view the interactive diagram.
          </div>
        </div>
      );

    case "docs-generator":
      return (
        <Tabs defaultValue="documented">
          <TabsList className="bg-background/50 p-1 h-auto gap-1">
            <TabsTrigger value="documented" className="h-7 text-xs px-3">Documented Code</TabsTrigger>
            <TabsTrigger value="readme" className="h-7 text-xs px-3">README.md</TabsTrigger>
            {result.openapi && <TabsTrigger value="openapi" className="h-7 text-xs px-3">OpenAPI</TabsTrigger>}
          </TabsList>
          <TabsContent value="documented" className="mt-3">
            <div className="flex justify-end mb-2">
              <Button variant="ghost" size="sm" onClick={() => onCopy(result.documentedCode)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
            </div>
            <Editor height="300px" language={language} theme="vs-dark" value={result.documentedCode}
              options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
          </TabsContent>
          <TabsContent value="readme" className="mt-3">
            <div className="flex justify-end mb-2">
              <Button variant="ghost" size="sm" onClick={() => onCopy(result.readme)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
            </div>
            <pre className="p-4 rounded-lg bg-background/50 border border-border/50 text-xs whitespace-pre-wrap font-code max-h-[300px] overflow-y-auto">{result.readme}</pre>
          </TabsContent>
          {result.openapi && (
            <TabsContent value="openapi" className="mt-3">
              <pre className="p-4 rounded-lg bg-background/50 border border-border/50 text-xs whitespace-pre-wrap font-code max-h-[300px] overflow-y-auto">{result.openapi}</pre>
            </TabsContent>
          )}
        </Tabs>
      );

    case "quality-scorer":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border/50">
            <div className="text-6xl font-bold text-primary font-code">{result.overall}</div>
            <div>
              <div className="text-3xl font-bold">{result.grade}</div>
              <p className="text-sm text-muted-foreground">{result.summary}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {result.dimensions?.map((d: any) => (
              <div key={d.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{d.name}</span>
                  <span className="font-code text-primary">{d.score}/100</span>
                </div>
                <Progress value={d.score} className="h-1.5" />
                <p className="text-[11px] text-muted-foreground">{d.description}</p>
              </div>
            ))}
          </div>
          {result.topIssues?.length > 0 && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-xs font-bold text-destructive uppercase tracking-wider mb-2">Top Issues</p>
              <ul className="space-y-1">
                {result.topIssues.map((issue: string, i: number) => (
                  <li key={i} className="text-xs flex items-start gap-1.5">
                    <span className="text-destructive">•</span> {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );

    case "smart-refactor":
    case "cicd-generator":
      const codeContent = toolId === "cicd-generator" ? result.yaml : result.refactoredCode;
      const lang = toolId === "cicd-generator" ? "yaml" : language;
      return (
        <div className="space-y-4">
          {result.explanation && (
            <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-sm">{result.explanation}</p>
            </div>
          )}
          {result.improvements?.length > 0 && (
            <div className="space-y-1.5">
              {result.improvements.map((imp: string, i: number) => (
                <div key={i} className="flex items-start gap-2 text-xs p-2 rounded bg-background/50 border border-border/50">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
                  {imp}
                </div>
              ))}
            </div>
          )}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Output</span>
              <Button variant="ghost" size="sm" onClick={() => onCopy(codeContent)} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
            </div>
            <Editor height="280px" language={lang} theme="vs-dark" value={codeContent}
              options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
          </div>
        </div>
      );

    case "test-generator":
      return (
        <Tabs defaultValue="unit">
          <TabsList className="bg-background/50 p-1 h-auto gap-1">
            <TabsTrigger value="unit" className="h-7 text-xs px-3">Unit Tests</TabsTrigger>
            {result.integrationTests && <TabsTrigger value="integration" className="h-7 text-xs px-3">Integration</TabsTrigger>}
          </TabsList>
          <div className="flex justify-between items-center mt-3 mb-2">
            <div className="flex gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-[10px]">{result.framework || "jest"}</Badge>
              {result.coverage && <Badge variant="outline" className="text-[10px] text-primary border-primary/30">~{result.coverage} coverage</Badge>}
            </div>
            <Button variant="ghost" size="sm" onClick={() => onCopy(result.unitTests || "")} className="h-6 text-xs"><Copy className="h-3 w-3 mr-1" /> Copy</Button>
          </div>
          <TabsContent value="unit" className="mt-0">
            <Editor height="320px" language="typescript" theme="vs-dark" value={result.unitTests || "// No unit tests generated"}
              options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
          </TabsContent>
          {result.integrationTests && (
            <TabsContent value="integration" className="mt-0">
              <Editor height="320px" language="typescript" theme="vs-dark" value={result.integrationTests}
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineHeight: 20, padding: { top: 8 }, scrollBeyondLastLine: false }} />
            </TabsContent>
          )}
        </Tabs>
      );

    case "performance-profiler":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">Complexity</p>
              <p className="text-xl font-bold font-code text-primary">{result.complexity}</p>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">Est. Improvement</p>
              <p className="text-xl font-bold text-green-400">{result.estimatedImprovement}</p>
            </div>
          </div>
          {result.bottlenecks?.map((b: any, i: number) => (
            <div key={i} className={`p-3 rounded-lg border ${severityColor(b.severity)}`}>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className={`text-[10px] ${severityColor(b.severity)}`}>{b.severity}</Badge>
                <span className="text-sm font-semibold">{b.name}</span>
              </div>
              <p className="text-xs opacity-80 mb-1">{b.impact}</p>
              {b.location && <p className="text-xs font-code opacity-60">📍 {b.location}</p>}
              <p className="text-xs text-primary mt-2">✓ {b.fix}</p>
            </div>
          ))}
          {result.suggestions?.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Optimization Suggestions</p>
              {result.suggestions.map((s: string, i: number) => (
                <div key={i} className="flex items-start gap-2 text-xs p-2 rounded bg-background/50 border border-border/50">
                  <Sparkles className="h-3 w-3 text-yellow-400 flex-shrink-0 mt-0.5" />
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case "owasp-scan":
      return (
        <div className="space-y-3">
          <div className={`p-3 rounded-lg border ${severityColor(result.riskScore > 70 ? "critical" : result.riskScore > 40 ? "high" : "medium")}`}>
            <p className="text-xs font-bold uppercase tracking-wider">Risk Score: {result.riskScore}/100</p>
          </div>
          {result.vulnerabilities?.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-green-400" />
              <p className="text-sm font-semibold text-green-400">No vulnerabilities detected</p>
            </div>
          )}
          {result.vulnerabilities?.map((v: any, i: number) => (
            <div key={i} className={`p-3 rounded-lg border ${severityColor(v.severity)}`}>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className={`text-[10px] ${severityColor(v.severity)}`}>{v.severity}</Badge>
                <span className="text-sm font-semibold">{v.title}</span>
                {v.cwe && <span className="text-xs font-code opacity-60 ml-auto">{v.cwe}</span>}
              </div>
              <p className="text-xs opacity-80 mb-2">{v.detail}</p>
              {v.recommendation && <p className="text-xs text-primary">→ {v.recommendation}</p>}
            </div>
          ))}
        </div>
      );

    case "big-o":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-card border border-border/50 text-center">
              <p className="text-xs text-muted-foreground mb-1">Time Complexity</p>
              <p className="text-4xl font-bold font-code text-primary">{result.timeComplexity}</p>
            </div>
            <div className="p-4 rounded-lg bg-card border border-border/50 text-center">
              <p className="text-xs text-muted-foreground mb-1">Space Complexity</p>
              <p className="text-4xl font-bold font-code text-accent">{result.spaceComplexity}</p>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-background/50 border border-border/50">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Analysis</p>
            <p className="text-sm leading-relaxed">{result.explanation}</p>
          </div>
        </div>
      );

    default:
      return (
        <pre className="text-xs font-code whitespace-pre-wrap text-muted-foreground bg-background/50 p-4 rounded-lg border border-border/50 max-h-[500px] overflow-y-auto">
          {JSON.stringify(result, null, 2)}
        </pre>
      );
  }
}
