"use client";

import { useState, useActionState, DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Terminal, FileCode2, Eraser, Code2, ShieldAlert, Cpu } from "lucide-react";
import { analyzeCode } from "@/app/actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { TiltCard } from "@/components/tilt-card";
import { motion, AnimatePresence } from "motion/react";
import Editor from "@monaco-editor/react";

export default function AnalyzerPage() {
  const [code, setCode] = useState("// Welcome to CodeGuardian.\n// Drag & Drop a file or paste your code here for deep analysis.\n");
  const [language, setLanguage] = useState("typescript");
  const [isDragging, setIsDragging] = useState(false);

  // We use the Server Action from actions.ts which handles redirection to the results page
  const [state, formAction, isPending] = useActionState(analyzeCode, null);

  const handleClear = () => {
    setCode("");
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const text = await file.text();
      setCode(text);

      if (file.name.endsWith('.ts') || file.name.endsWith('.tsx')) setLanguage('typescript');
      else if (file.name.endsWith('.js') || file.name.endsWith('.jsx')) setLanguage('javascript');
      else if (file.name.endsWith('.py')) setLanguage('python');
      else if (file.name.endsWith('.go')) setLanguage('go');
      else if (file.name.endsWith('.rs')) setLanguage('rust');
    }
  };

  const lineCount = code.split('\n').length;
  const charCount = code.length;
  const kbSize = (charCount / 1024).toFixed(2);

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
            Submit your source code for algorithmic optimization, security auditing, and technical debt scoring.
          </p>
        </div>
      </div>

      <form action={formAction} className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        <input type="hidden" name="code" value={code} />
        
        {/* Left Column: Configuration Panel */}
        <div className="w-full lg:w-[320px] xl:w-[380px] flex flex-col gap-6 shrink-0">
          <TiltCard>
            <Card className="bg-card/40 backdrop-blur-2xl border-border/50 shadow-xl h-full flex flex-col">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="text-lg flex items-center justify-between">
                  Analysis Config
                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                    Llama 3.1 8B
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col flex-1 p-6 space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Language Context</label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-full bg-background/50 border-border/50 h-10">
                      <SelectValue placeholder="Language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="typescript">TypeScript</SelectItem>
                      <SelectItem value="javascript">JavaScript</SelectItem>
                      <SelectItem value="python">Python</SelectItem>
                      <SelectItem value="go">Go Lang</SelectItem>
                      <SelectItem value="rust">Rust</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4 flex-1">
                  <label className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Execution Modes</label>
                  
                  <div className="flex gap-4 items-start p-3 rounded-lg bg-background/30 border border-border/50">
                    <Code2 className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold">Static Audit</h4>
                      <p className="text-xs text-muted-foreground">Checks AST patterns and syntax constraints.</p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start p-3 rounded-lg bg-background/30 border border-border/50">
                    <Cpu className="h-5 w-5 text-accent mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold">AI Reasoning</h4>
                      <p className="text-xs text-muted-foreground">Evaluates Big-O complexity and refactoring paths.</p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start p-3 rounded-lg bg-background/30 border border-border/50">
                    <ShieldAlert className="h-5 w-5 text-destructive mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold">Vulnerability Scan</h4>
                      <p className="text-xs text-muted-foreground">Flags OWASP top 10 and hardcoded secrets.</p>
                    </div>
                  </div>
                </div>

                {state?.error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium animate-in zoom-in-95">
                    {state.error}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={isPending || code.length < 10}
                  className="w-full h-14 text-lg font-bold group relative overflow-hidden transition-all shadow-[0_0_40px_-10px_rgba(var(--primary-rgb),0.5)] active:scale-[0.98]"
                >
                  {isPending ? (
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
              </CardContent>
            </Card>
          </TiltCard>
        </div>

        {/* Right Column: Monaco Editor */}
        <div 
          className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl group transition-all duration-300"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Glassmorphic overlay base */}
          <div className="absolute inset-0 bg-card/60 backdrop-blur-xl z-0" />
          
          <div className="absolute top-0 left-0 right-0 h-12 border-b border-border/50 bg-background/40 backdrop-blur-md z-20 flex items-center justify-between px-4">
             <div className="flex items-center gap-4 text-xs font-code text-muted-foreground">
                <span className="flex items-center gap-1.5"><Terminal className="h-3.5 w-3.5" /> workspace.{language === 'typescript' ? 'ts' : language === 'javascript' ? 'js' : language}</span>
             </div>
             <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground mr-2">
                  <span className="flex items-center gap-1"><FileCode2 className="h-3 w-3" /> LF</span>
                  <span>UTF-8</span>
                </div>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleClear}
                  className="h-8 text-xs hover:bg-destructive/20 hover:text-destructive transition-colors text-muted-foreground"
                >
                  <Eraser className="mr-1.5 h-3 w-3" />
                  Clear
                </Button>
             </div>
          </div>

          <AnimatePresence>
            {isDragging && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm border-2 border-dashed border-primary rounded-2xl m-2"
              >
                <div className="flex flex-col items-center text-primary pointer-events-none">
                  <FileCode2 className="h-20 w-20 mb-6 animate-bounce text-accent" />
                  <p className="font-headline font-bold text-3xl">Drop code to load into editor</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isPending && (
              <motion.div 
                initial={{ top: 0, opacity: 0 }}
                animate={{ top: "100%", opacity: [0, 1, 1, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 right-0 h-1 bg-accent z-40 shadow-[0_0_30px_rgba(var(--accent-rgb),1)]"
              />
            )}
          </AnimatePresence>

          <div className="absolute inset-0 top-12 z-10 p-2 pb-10">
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
                lineHeight: 24,
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorBlinking: "smooth",
                cursorSmoothCaretAnimation: "on",
                formatOnPaste: true,
              }}
              className="rounded-lg overflow-hidden"
            />
          </div>

          {/* Editor Metrics */}
          <div className="absolute bottom-0 left-0 right-0 h-8 border-t border-border/50 bg-background/60 backdrop-blur-md z-20 flex items-center justify-end px-4 text-[10px] font-bold tracking-wider uppercase text-muted-foreground">
             <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">Ln <span className="text-foreground">{lineCount}</span></span>
                <span className="flex items-center gap-1">Ch <span className="text-foreground">{charCount}</span></span>
                <span className="flex items-center gap-1">Size <span className="text-foreground">{kbSize} KB</span></span>
             </div>
          </div>
        </div>
      </form>
    </motion.main>
  );
}
