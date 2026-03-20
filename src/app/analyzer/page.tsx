"use client";

import { useState, useRef, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Sparkles, Terminal, FileCode2, Eraser, Code2, Globe } from "lucide-react";
import { analyzeCode } from "@/app/actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function AnalyzerPage() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("typescript");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // We use the Server Action from actions.ts which handles redirection to the results page
  const [state, formAction, isPending] = useActionState(analyzeCode, null);

  const handleClear = () => {
    setCode("");
    if (textareaRef.current) textareaRef.current.focus();
  };

  const lineCount = code.split('\n').length;
  const charCount = code.length;
  const kbSize = (charCount / 1024).toFixed(2);

  return (
    <main className="p-4 md:p-10 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div className="space-y-1">
          <Badge variant="outline" className="mb-2 border-primary/30 text-primary bg-primary/5 px-3 py-0.5">
            Llama 3.1 8B Engine
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">Guardian <span className="text-primary">Editor</span></h1>
          <p className="text-muted-foreground max-w-lg">
            Paste your source code for deep algorithmic analysis, security auditing, and technical debt scoring.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-md border text-xs font-medium text-muted-foreground">
            <Globe className="h-3.5 w-3.5" />
            v1.2.0-stable
          </div>
        </div>
      </div>

      <form action={formAction} className="space-y-6">
        <Card className="bg-card/70 backdrop-blur-xl border-border/50 shadow-2xl overflow-hidden ring-1 ring-primary/5">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 px-6 py-4">
            <div className="flex items-center gap-4">
               <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-[140px] h-8 bg-background border-border/50">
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
              <div className="h-4 w-px bg-border/50 hidden md:block" />
              <div className="hidden md:flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                <span className="flex items-center gap-1"><Terminal className="h-3 w-3" /> UTF-8</span>
                <span className="flex items-center gap-1"><FileCode2 className="h-3 w-3" /> LF</span>
              </div>
            </div>
            <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={handleClear}
              className="h-8 text-xs hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
              <Eraser className="mr-2 h-3.5 w-3.5" />
              Clear Workspace
            </Button>
          </CardHeader>

          <CardContent className="p-0 relative group">
            {/* Gutter / Line Numbers */}
            <div className="absolute left-0 top-0 bottom-0 w-12 bg-muted/20 border-r border-border/50 flex flex-col items-center pt-4 pointer-events-none select-none z-10">
              {Array.from({ length: Math.max(15, lineCount) }).map((_, i) => (
                <span key={i} className="text-[11px] font-code text-muted-foreground/40 leading-[1.625rem]">
                  {i + 1}
                </span>
              ))}
            </div>

            <Textarea
              ref={textareaRef}
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="// Paste your code here for analysis..."
              className="min-h-[500px] pl-16 pr-6 py-4 font-code text-[14px] leading-relaxed bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none transition-all placeholder:text-muted-foreground/30"
              required
            />

            {/* Editor Metrics Overlay */}
            <div className="absolute bottom-4 right-4 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
               <div className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-md border border-border/50 shadow-sm text-[10px] font-bold text-muted-foreground">
                  <span className="flex items-center gap-1">LINES: <span className="text-foreground">{lineCount}</span></span>
                  <span className="w-1 h-1 rounded-full bg-border" />
                  <span className="flex items-center gap-1">CHARS: <span className="text-foreground">{charCount}</span></span>
                  <span className="w-1 h-1 rounded-full bg-border" />
                  <span className="flex items-center gap-1">SIZE: <span className="text-foreground">{kbSize} KB</span></span>
               </div>
            </div>
          </CardContent>
        </Card>

        {state?.error && (
          <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium animate-in zoom-in-95">
            {state.error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isPending || code.length < 10}
          className="w-full h-14 text-lg font-bold group relative overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          {isPending ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Initializing Guardian Logic...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent animate-pulse" />
              Analyze with Llama 3.1 8B
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            </div>
          )}
        </Button>
      </form>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 opacity-60">
        <div className="flex flex-col items-center text-center space-y-2">
          <Code2 className="h-6 w-6 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-widest">Static Audit</h3>
          <p className="text-xs text-muted-foreground">Comprehensive check of patterns and syntax.</p>
        </div>
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <h3 className="text-sm font-bold uppercase tracking-widest">AI Reasoning</h3>
          <p className="text-xs text-muted-foreground">LLM analysis of intent and complexity.</p>
        </div>
        <div className="flex flex-col items-center text-center space-y-2">
          <Sparkles className="h-6 w-6 text-accent" />
          <h3 className="text-sm font-bold uppercase tracking-widest">Growth Vector</h3>
          <p className="text-xs text-muted-foreground">Actionable steps to zero technical debt.</p>
        </div>
      </div>
    </main>
  );
}
