"use client";

import { useState, useCallback, useRef, DragEvent, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Loader2, Sparkles, Terminal, FileCode2, Eraser, Code2, ShieldAlert, Cpu,
  Upload, Github, GitMerge, FolderOpen, Globe, CheckCircle2, XCircle,
  Zap, AlertTriangle, RefreshCw
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TiltCard } from "@/components/tilt-card";
import { motion, AnimatePresence } from "motion/react";
import Editor from "@monaco-editor/react";
import { createAnalysisWebSocket, analyzeFile, analyzeGithubRepo, runFullAnalysis } from "@/lib/api-client";
import type { AnalysisResult } from "@/lib/types";
import ResultsView from "@/features/analyzer/components/results/results-view";
import { useToast } from "@/hooks/use-toast";

type InputMode = "code" | "file" | "github" | "gitlab";

const LANGUAGE_EXTENSIONS: Record<string, string> = {
  ".ts": "typescript", ".tsx": "typescript", ".js": "javascript", ".jsx": "javascript",
  ".py": "python", ".go": "go", ".rs": "rust", ".java": "java", ".cs": "csharp",
  ".rb": "ruby", ".php": "php", ".cpp": "cpp", ".c": "c", ".swift": "swift",
  ".kt": "kotlin", ".vue": "javascript", ".svelte": "javascript",
};

export default function AnalyzerPage() {
  const { toast } = useToast();

  // Input states
  const [inputMode, setInputMode] = useState<InputMode>("code");
  const [code, setCode] = useState("// Welcome to CodeGuardian Deep Analyzer.\n// Paste or drop code here, upload a file, or enter a repository URL.\n");
  const [language, setLanguage] = useState("typescript");
  const [githubUrl, setGithubUrl] = useState("");
  const [gitlabUrl, setGitlabUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Analysis states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [progressStage, setProgressStage] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const [error, setError] = useState<string | null>(null);

  // Analysis options
  const [useWebSocket, setUseWebSocket] = useState(false);
  const wsCleanupRef = useRef<(() => void) | null>(null);

  // ── Drag & Drop ────────────────────────────────────────────────────────────
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragging(false); };

  const loadFileContent = useCallback(async (file: File) => {
    const text = await file.text();
    setCode(text);
    setUploadedFile(file);
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (LANGUAGE_EXTENSIONS[ext]) setLanguage(LANGUAGE_EXTENSIONS[ext]);
    toast({ title: `Loaded: ${file.name}`, description: `${text.split("\n").length} lines · ${(file.size / 1024).toFixed(1)} KB` });
  }, [toast]);

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await loadFileContent(files[0]);
      setInputMode("code");
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await loadFileContent(file);
      setInputMode("code");
    }
  };

  // ── Run Analysis ───────────────────────────────────────────────────────────
  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);
    setAnalysisResult(null);
    setProgress(0);

    try {
      if (inputMode === "github") {
        if (!githubUrl.trim()) throw new Error("Please enter a GitHub repository URL.");
        setProgressMessage("Fetching repository data from GitHub...");
        setProgress(20);
        const result = await analyzeGithubRepo(githubUrl.trim(), branch);
        setProgress(100);
        setAnalysisResult({
          score: result.score,
          issues: result.issues,
          explanation: result.architectureSummary,
          securityVulnerabilities: result.securityVulnerabilities,
          walkthrough: result.analysis,
        });
      } else if (inputMode === "gitlab") {
        if (!gitlabUrl.trim()) throw new Error("Please enter a GitLab repository URL.");
        setProgressMessage("Fetching repository data from GitLab...");
        setProgress(20);
        const result = await analyzeGithubRepo(gitlabUrl.trim(), branch);
        setProgress(100);
        setAnalysisResult({
          score: result.score,
          issues: result.issues,
          explanation: result.architectureSummary,
          securityVulnerabilities: result.securityVulnerabilities,
          walkthrough: result.analysis,
        });
      } else if (inputMode === "file" && uploadedFile) {
        setProgressMessage("Uploading and analyzing file...");
        setProgress(30);
        const result = await analyzeFile(uploadedFile, "quality,security,complexity");
        setProgress(100);
        setAnalysisResult({
          score: result.quality?.score || 0,
          issues: result.quality?.issues || [],
          explanation: `Analyzed ${result.filename} (${result.linesOfCode} lines, ${result.sizeKB} KB)`,
          securityVulnerabilities: result.security?.vulnerabilities || [],
          riskScore: result.security?.riskScore,
          complexity: result.complexity,
        });
      } else {
        // Code mode — use standard analysis
        if (code.length < 10) throw new Error("Please enter at least 10 characters of code.");
        
        if (useWebSocket) {
          await new Promise<void>((resolve, reject) => {
            wsCleanupRef.current = createAnalysisWebSocket(
              code,
              (pct, msg, stage) => {
                setProgress(pct);
                setProgressMessage(msg);
                setProgressStage(stage);
              },
              (result) => {
                setProgress(100);
                setAnalysisResult(result);
                resolve();
              },
              (errMsg) => {
                reject(new Error(errMsg));
              }
            );
          });
        } else {
          setProgressMessage("Analyzing code quality...");
          setProgress(25);
          const result = await runFullAnalysis(code);
          setProgress(100);
          setAnalysisResult(result);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      setError(msg);
      // Try fallback if WebSocket failed
      if (useWebSocket && inputMode === "code") {
        setUseWebSocket(false);
        toast({ title: "WebSocket unavailable", description: "Switching to standard analysis mode.", variant: "destructive" });
      }
    } finally {
      setIsAnalyzing(false);
      wsCleanupRef.current = null;
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setError(null);
    setProgress(0);
    setProgressMessage("");
  };

  // ── Computed Metrics ───────────────────────────────────────────────────────
  const lineCount = code.split("\n").length;
  const charCount = code.length;
  const kbSize = (charCount / 1024).toFixed(2);

  // ── If we have results, show them ─────────────────────────────────────────


  if (analysisResult) {
    return (
      <main className="flex-1 p-4 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <Button variant="outline" onClick={handleReset} className="gap-2 border-border/50">
            <RefreshCw className="h-4 w-4" /> New Analysis
          </Button>
          <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">Analysis Complete</Badge>
        </div>
        <ResultsView code={inputMode === "code" ? code : `// Repository: ${githubUrl || gitlabUrl}\n// File: ${uploadedFile?.name || "unknown"}`} analysisResult={analysisResult} />
      </main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="p-4 md:p-8 w-full max-w-screen-2xl mx-auto h-[calc(100vh-4rem)] flex flex-col"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Deep <span className="text-primary">Analyzer</span></h1>
          <p className="text-sm text-muted-foreground">
            Multi-dimensional code intelligence: quality audit, security scan, complexity analysis, and AI recommendations.
          </p>
        </div>
        <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 hidden md:flex gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          Powered by Groq · Llama 3.3
        </Badge>
      </div>

      {/* Analysis Progress Overlay */}
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-4 p-4 rounded-xl bg-card/80 backdrop-blur-xl border border-primary/20 shadow-lg"
          >
            <div className="flex items-center gap-3 mb-3">
              <Loader2 className="h-5 w-5 text-primary animate-spin flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-primary">{progressMessage || "Initializing analysis..."}</p>
                {progressStage && <p className="text-xs text-muted-foreground">Stage: {progressStage}</p>}
              </div>
              <span className="text-sm font-code text-primary">{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="mb-4 p-4 rounded-xl bg-destructive/10 border border-destructive/30 flex flex-col gap-3"
          >
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-destructive">
                  Analysis Failed {progressStage ? `during ${progressStage}` : ""}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{error}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setError(null)} className="h-6 w-6 p-0">
                <XCircle className="h-3 w-3" />
              </Button>
            </div>
            <div className="flex gap-2 ml-8 mt-2">
              <Button variant="default" size="sm" onClick={runAnalysis} className="h-8">
                <RefreshCw className="mr-2 h-3 w-3" /> Retry Analysis
              </Button>
              <Button variant="outline" size="sm" className="h-8 border-destructive/30 text-destructive hover:bg-destructive/10">
                <AlertTriangle className="mr-2 h-3 w-3" /> Report Bug
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Left Column: Config Panel */}
        <div className="w-full lg:w-[340px] xl:w-[380px] flex flex-col gap-4 shrink-0 min-h-0">
          <TiltCard className="h-full flex flex-col min-h-0">
            <Card className="bg-card/40 backdrop-blur-2xl border-border/50 shadow-xl h-full flex flex-col min-h-0">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="text-lg flex items-center justify-between">
                  Analysis Config
                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                    Llama 3.3 70B
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col flex-1 p-5 space-y-5 overflow-y-auto">

                {/* Input Mode Tabs */}
                <div className="space-y-2">
                  <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Input Source</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { mode: "code" as InputMode, icon: Code2, label: "Code" },
                      { mode: "file" as InputMode, icon: Upload, label: "File" },
                      { mode: "github" as InputMode, icon: Github, label: "GitHub" },
                      { mode: "gitlab" as InputMode, icon: GitMerge, label: "GitLab" },
                    ]).map(({ mode, icon: Icon, label }) => (
                      <button
                        key={mode}
                        onClick={() => setInputMode(mode)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all border ${
                          inputMode === mode
                            ? "bg-primary/20 border-primary/50 text-primary"
                            : "bg-background/30 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional Input Fields */}
                {inputMode === "code" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Language Context</label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger className="w-full bg-background/50 border-border/50 h-9">
                        <SelectValue placeholder="Language" />
                      </SelectTrigger>
                      <SelectContent>
                        {["typescript", "javascript", "python", "go", "rust", "java", "csharp", "cpp", "ruby", "php", "swift", "kotlin"].map(l => (
                          <SelectItem key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {inputMode === "file" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Upload File</label>
                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect}
                      accept=".ts,.tsx,.js,.jsx,.py,.go,.rs,.java,.cs,.rb,.php,.cpp,.c,.swift,.kt,.vue,.svelte" />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex flex-col items-center gap-2 p-4 rounded-lg border-2 border-dashed border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all text-muted-foreground hover:text-primary"
                    >
                      <FolderOpen className="h-8 w-8" />
                      <span className="text-xs font-medium">
                        {uploadedFile ? uploadedFile.name : "Click to select a file"}
                      </span>
                    </button>
                    {uploadedFile && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                        {(uploadedFile.size / 1024).toFixed(1)} KB · {uploadedFile.name.split(".").pop()?.toUpperCase()}
                      </div>
                    )}
                  </div>
                )}

                {(inputMode === "github" || inputMode === "gitlab") && (
                  <div className="space-y-3">
                    <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                      {inputMode === "github" ? "GitHub" : "GitLab"} Repository URL
                    </label>
                    <Input
                      placeholder={`https://${inputMode}.com/owner/repo`}
                      value={inputMode === "github" ? githubUrl : gitlabUrl}
                      onChange={(e) => inputMode === "github" ? setGithubUrl(e.target.value) : setGitlabUrl(e.target.value)}
                      className="bg-background/50 border-border/50 text-sm h-9"
                    />
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">Branch</label>
                      <Input
                        placeholder="main"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="bg-background/50 border-border/50 text-sm h-8"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Analyzes repository structure, code quality, security, and architecture via the {inputMode === "github" ? "GitHub" : "GitLab"} API.
                    </p>
                  </div>
                )}

                {/* Analysis Modes */}
                <div className="space-y-2">
                  <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Analysis Engines</label>
                  <div className="space-y-1.5">
                    {[
                      { icon: Code2, label: "Static Audit", desc: "AST patterns & syntax", color: "text-primary" },
                      { icon: Cpu, label: "AI Reasoning", desc: "Big-O & refactoring paths", color: "text-accent" },
                      { icon: ShieldAlert, label: "Vulnerability Scan", desc: "OWASP Top 10 & CWE", color: "text-destructive" },
                      { icon: Zap, label: "Performance Profile", desc: "Bottleneck detection", color: "text-yellow-400" },
                    ].map(({ icon: Icon, label, desc, color }) => (
                      <div key={label} className="flex gap-3 items-start p-2.5 rounded-lg bg-background/30 border border-border/50">
                        <Icon className={`h-4 w-4 ${color} mt-0.5 flex-shrink-0`} />
                        <div>
                          <h4 className="text-xs font-semibold">{label}</h4>
                          <p className="text-[10px] text-muted-foreground">{desc}</p>
                        </div>
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary ml-auto mt-0.5" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
              
              <div className="p-5 pt-0 mt-auto shrink-0">
                <Button
                  onClick={runAnalysis}
                  size="lg"
                  disabled={isAnalyzing || (inputMode === "code" && code.length < 10) || (inputMode === "file" && !uploadedFile) || ((inputMode === "github") && !githubUrl.trim()) || ((inputMode === "gitlab") && !gitlabUrl.trim())}
                  className="w-full h-12 text-base font-bold group relative overflow-hidden transition-all shadow-[0_0_40px_-10px_rgba(var(--primary-rgb),0.5)] active:scale-[0.98]"
                >
                  {isAnalyzing ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Analyzing...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-accent group-hover:animate-spin" />
                      Execute Analysis
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    </div>
                  )}
                </Button>
              </div>
            </Card>
          </TiltCard>
        </div>

        {/* Right Column: Monaco Editor / URL Input */}
        {(inputMode === "code" || inputMode === "file") ? (
          <div
            className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl group transition-all duration-300"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="absolute inset-0 bg-card/60 backdrop-blur-xl z-0" />

            {/* Editor Top Bar */}
            <div className="absolute top-0 left-0 right-0 h-11 border-b border-border/50 bg-background/40 backdrop-blur-md z-20 flex items-center justify-between px-4">
              <div className="flex items-center gap-4 text-xs font-code text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5" />
                  {uploadedFile ? uploadedFile.name : `workspace.${language === "typescript" ? "ts" : language === "javascript" ? "js" : language}`}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-3 text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                  <span className="flex items-center gap-1"><FileCode2 className="h-3 w-3" /> LF</span>
                  <span>UTF-8</span>
                </div>
                <Button
                  type="button" variant="ghost" size="sm"
                  onClick={() => { setCode(""); setUploadedFile(null); }}
                  className="h-7 text-xs hover:bg-destructive/20 hover:text-destructive transition-colors text-muted-foreground"
                >
                  <Eraser className="mr-1.5 h-3 w-3" /> Clear
                </Button>
                <Button
                  type="button" variant="ghost" size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 text-xs hover:bg-primary/20 hover:text-primary transition-colors text-muted-foreground"
                >
                  <Upload className="mr-1.5 h-3 w-3" /> Upload
                </Button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} />
              </div>
            </div>

            {/* Drag overlay */}
            <AnimatePresence>
              {isDragging && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm border-2 border-dashed border-primary rounded-2xl m-2"
                >
                  <div className="flex flex-col items-center text-primary pointer-events-none">
                    <FileCode2 className="h-20 w-20 mb-6 animate-bounce text-accent" />
                    <p className="font-headline font-bold text-3xl">Drop file to analyze</p>
                    <p className="text-sm text-muted-foreground mt-2">Supports: TS, JS, Python, Go, Rust, Java, C#, and more</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Analysis Scan Line */}
            <AnimatePresence>
              {isAnalyzing && (
                <motion.div
                  initial={{ top: 0, opacity: 0 }}
                  animate={{ top: "100%", opacity: [0, 1, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute left-0 right-0 h-px bg-accent z-40 shadow-[0_0_30px_rgba(var(--accent-rgb),1)]"
                />
              )}
            </AnimatePresence>

            {/* Monaco Editor */}
            <div className="absolute inset-0 top-11 z-10 pb-8">
              <Editor
                height="100%"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={(value) => setCode(value || "")}
                options={{
                  minimap: { enabled: true },
                  fontSize: 14,
                  fontFamily: '"Fira Code", "Source Code Pro", monospace',
                  fontLigatures: true,
                  lineHeight: 24,
                  padding: { top: 16 },
                  scrollBeyondLastLine: false,
                  smoothScrolling: true,
                  cursorBlinking: "smooth",
                  cursorSmoothCaretAnimation: "on",
                  formatOnPaste: true,
                  wordWrap: "on",
                }}
              />
            </div>

            {/* Editor Status Bar */}
            <div className="absolute bottom-0 left-0 right-0 h-7 border-t border-border/50 bg-background/60 backdrop-blur-md z-20 flex items-center justify-between px-4 text-[10px] font-bold tracking-wider uppercase text-muted-foreground">
              <span className="flex items-center gap-1 text-primary">
                <Globe className="h-3 w-3" /> {language.charAt(0).toUpperCase() + language.slice(1)}
              </span>
              <div className="flex items-center gap-3">
                <span>Ln <span className="text-foreground">{lineCount}</span></span>
                <span>Ch <span className="text-foreground">{charCount}</span></span>
                <span>Size <span className="text-foreground">{kbSize} KB</span></span>
              </div>
            </div>
          </div>
        ) : (
          /* URL Input Panel for GitHub/GitLab */
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <TiltCard className="w-full max-w-2xl">
              <Card className="bg-card/40 backdrop-blur-2xl border-border/50 shadow-xl p-8">
                <div className="flex flex-col items-center text-center gap-6">
                  {inputMode === "github" ? (
                    <Github className="h-16 w-16 text-primary" />
                  ) : (
                    <GitMerge className="h-16 w-16 text-primary" />
                  )}
                  <div>
                    <h2 className="text-2xl font-bold font-headline">
                      {inputMode === "github" ? "GitHub" : "GitLab"} Repository Analyzer
                    </h2>
                    <p className="text-muted-foreground mt-2">
                      Enter the repository URL in the config panel on the left, then click Execute Analysis to get a full AI-powered audit of the entire codebase.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 w-full text-sm">
                    {["Code Quality Score", "Security Vulnerabilities", "Architecture Analysis", "AI Recommendations"].map((item) => (
                      <div key={item} className="flex items-center gap-2 p-3 rounded-lg bg-background/50 border border-border/50">
                        <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                        <span className="text-muted-foreground">{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="w-full p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-left">
                    <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300/80">
                      Public repositories only. For private repos, set a GITHUB_TOKEN environment variable in the backend .env file.
                    </p>
                  </div>
                </div>
              </Card>
            </TiltCard>
          </div>
        )}
      </div>
    </motion.main>
  );
}
