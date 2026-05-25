'use client';

import { useState, useMemo, type FC, useEffect } from 'react';
import type { RefactorState, AnalysisResult, SecurityVulnerability, TestGenState, ChatMessage } from '@/lib/types';
import { AlertTriangle, Bot, CheckCircle, Code, Copy, Diamond, FileCode2, Github, Loader2, Sparkles, Wand2, XCircle, ShieldAlert, Zap, BookOpen, FlaskConical, History as HistoryIcon, ShieldCheck, MessageSquare, Send, Activity, Gauge, GitBranch, Network } from 'lucide-react';
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip } from 'recharts';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { collection, serverTimestamp, doc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { refactorCode } from '@/ai/flows/refactor-code';
import { generateTests } from '@/ai/flows/generate-tests';
import { askGuardian } from '@/ai/flows/code-chat';
import { ScrollArea } from '@/components/ui/scroll-area';

// New UI Components needed
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { BarChart3D } from '@/components/charts/bar-3d';
import { TiltCard } from '@/components/tilt-card';

const ScoreChart: FC<{ score: number }> = ({ score }) => {
  const color = useMemo(() => {
    if (score >= 80) return '#4CAF50';
    if (score >= 50) return '#FF9800';
    return '#F44336';
  }, [score]);

  const scores = [
    { label: "Technical Debt", value: 100 - score, color: "#F44336" },
    { label: "Code Quality", value: score, color: color },
    { label: "Maintainability", value: Math.min(100, score + 10), color: "#3F51B5" }
  ];

  return <BarChart3D scores={scores} />;
};


const GitCommitSimulator: FC<{ score: number, issuesCount: number }> = ({ score, issuesCount }) => {
    const [status, setStatus] = useState<'idle' | 'checking' | 'passed' | 'failed'>('idle');
    const [commitThreshold, setCommitThreshold] = useState([70]);
    const [strictMode, setStrictMode] = useState(false);
  
    const handleCommit = () => {
      setStatus('checking');
      setTimeout(() => {
        if (score >= commitThreshold[0] && (!strictMode || issuesCount === 0)) {
          setStatus('passed');
        } else {
          setStatus('failed');
        }
      }, 1500);
    };

    useEffect(() => {
       if (status !== 'idle' && status !== 'checking') {
          // Re-evaluate live if threshold changes
          if (score >= commitThreshold[0] && (!strictMode || issuesCount === 0)) {
             setStatus('passed');
          } else {
             setStatus('failed');
          }
       }
    }, [commitThreshold, strictMode, score, issuesCount, status]);
  
    return (
      <TiltCard>
        <Card className="bg-card/70 backdrop-blur-xl border-border/50 shadow-lg shadow-primary/5 h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Github />
              Git Pre-Commit Hook
            </CardTitle>
            <CardDescription>
              Configure threshold rules to simulate a `git commit` hook.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
               <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                     <Label>Commit Threshold Score: {commitThreshold[0]}</Label>
                  </div>
                  <Slider 
                     value={commitThreshold} 
                     onValueChange={setCommitThreshold} 
                     max={100} 
                     min={10} 
                     step={1} 
                     className="py-2" 
                  />
               </div>
               <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                     <Label>Strict Mode</Label>
                     <p className="text-xs text-muted-foreground">Fail if any issues exist</p>
                  </div>
                  <Switch checked={strictMode} onCheckedChange={setStrictMode} />
               </div>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-lg border bg-background/50 p-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary transition-all duration-300">
                {status === 'idle' && <Github className="h-8 w-8 text-muted-foreground" />}
                {status === 'checking' && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
                {status === 'passed' && <CheckCircle className="h-8 w-8 text-accent animate-in zoom-in" />}
                {status === 'failed' && <XCircle className="h-8 w-8 text-destructive animate-in zoom-in" />}
              </div>
              
              <div className="text-center h-12 flex items-center justify-center">
                {status === 'checking' && <p className="text-sm text-primary">Running analysis...</p>}
                {status === 'passed' && (
                  <div className="animate-in fade-in slide-in-from-bottom-2">
                    <p className="font-semibold text-accent">Commit Successful!</p>
                  </div>
                )}
                {status === 'failed' && (
                  <div className="animate-in fade-in slide-in-from-bottom-2">
                    <p className="font-semibold text-destructive">
                       Commit Rejected! {strictMode && issuesCount > 0 ? 'Strict Mode active.' : `Score below ${commitThreshold[0]}.`}
                    </p>
                  </div>
                )}
              </div>
    
              <Button onClick={handleCommit} disabled={status === 'checking'} className="w-full transition-all active:scale-95">
                git commit -m "feat: new changes"
              </Button>
            </div>
          </CardContent>
        </Card>
      </TiltCard>
    );
};

const BenchmarkSimulator: FC<{ complexity: any }> = ({ complexity }) => {
   const [progress, setProgress] = useState(0);
   const [isSimulating, setIsSimulating] = useState(false);
   const [data, setData] = useState<any[]>([]);

   const runSimulation = () => {
      setIsSimulating(true);
      setProgress(0);
      setData([]);
      
      const tc = complexity?.timeComplexity || 'O(n)';
      
      let currentProgress = 0;
      const interval = setInterval(() => {
         currentProgress += 10;
         setProgress(currentProgress);
         
         const N = currentProgress * 100;
         let originalTime = N;
         if (tc.includes('n^2')) originalTime = N * N / 1000;
         else if (tc.includes('log')) originalTime = N * Math.log2(N);

         // Simulated optimized baseline (usually O(n log n) or O(n))
         let optimizedTime = N * Math.log2(N + 1) * 0.5; 
         if (tc.includes('1') || tc.includes('log')) { originalTime = 10; optimizedTime = 5; }

         setData(prev => [...prev, { N, original: Math.floor(originalTime), optimized: Math.floor(optimizedTime) }]);

         if (currentProgress >= 100) {
            clearInterval(interval);
            setIsSimulating(false);
         }
      }, 150);
   };

   return (
      <Card className="bg-card/70 backdrop-blur-xl border-border/50">
          <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5 text-accent" /> Performance Benchmark Simulator
              </CardTitle>
              <CardDescription>
                 Simulate execution time vs data size (N) comparing Original Code vs Optimized Algorithm.
              </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
              <Button onClick={runSimulation} disabled={isSimulating} className="w-full">
                 {isSimulating ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Gauge className="mr-2 h-4 w-4" />}
                 {isSimulating ? 'Running Simulation...' : 'Run Performance Benchmark'}
              </Button>
              
              {progress > 0 && (
                  <div className="space-y-2 animate-in fade-in">
                      <div className="flex justify-between text-xs text-muted-foreground font-code">
                         <span>Running benchmark ops/sec...</span>
                         <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="h-2 bg-muted/50" />
                  </div>
              )}

              {data.length > 0 && (
                  <div className="h-[250px] w-full mt-4 animate-in fade-in slide-in-from-bottom-4">
                     <ResponsiveContainer width="100%" height="100%">
                         <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                             <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                             <XAxis dataKey="N" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                             <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                             <RechartsTooltip 
                                contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                                labelStyle={{ color: 'hsl(var(--foreground))' }}
                             />
                             <Line type="monotone" dataKey="original" stroke="hsl(var(--destructive))" strokeWidth={3} name={`Original ${complexity?.timeComplexity || ''}`} dot={false} />
                             <Line type="monotone" dataKey="optimized" stroke="hsl(var(--accent))" strokeWidth={3} name="Optimized Code" dot={false} />
                         </LineChart>
                     </ResponsiveContainer>
                  </div>
              )}
          </CardContent>
      </Card>
   );
};

const ASTVisualizer: FC<{ code: string }> = ({ code }) => {
    // Lightweight client-side scanner
    const nodes = useMemo(() => {
       const lines = code.split('\n');
       const items = [];
       for (let i = 0; i < lines.length; i++) {
           const line = lines[i].trim();
           if (line.startsWith('import ')) items.push({ type: 'Import', label: line, line: i+1 });
           else if (line.match(/^(export )?(const|let|var) /)) items.push({ type: 'Declaration', label: line, line: i+1 });
           else if (line.match(/^(export )?(function|class) /)) items.push({ type: 'Structure', label: line, line: i+1 });
           else if (line.match(/^(for|while|if) ?\(/)) items.push({ type: 'ControlFlow', label: line, line: i+1 });
       }
       return items;
    }, [code]);

    return (
        <Card className="bg-card/70 backdrop-blur-xl border-border/50">
            <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                    <Network className="h-5 w-5 text-primary" /> AST Code Structure
                </CardTitle>
                <CardDescription>Lightweight structural representation of your code.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[350px] w-full rounded-md border border-border/50 bg-background/30 p-4">
                    <div className="space-y-3 font-code text-sm">
                        {nodes.length > 0 ? nodes.map((node, i) => (
                            <div key={i} className="flex items-center gap-4 py-1 animate-in fade-in" style={{ animationDelay: `${i * 30}ms` }}>
                                <Badge variant="outline" className={cn("w-28 justify-center text-[10px] font-bold shadow-sm", 
                                    node.type === 'Import' ? 'text-sky-400 border-sky-400/30 bg-sky-400/5' :
                                    node.type === 'Structure' ? 'text-accent border-accent/30 bg-accent/5' :
                                    node.type === 'Declaration' ? 'text-primary border-primary/30 bg-primary/5' :
                                    'text-yellow-400 border-yellow-400/30 bg-yellow-400/5'
                                )}>
                                    {node.type}
                                </Badge>
                                <span className="text-muted-foreground w-[40px] text-xs tabular-nums text-right">L{node.line}</span>
                                <div className="h-px bg-border/50 w-4"></div>
                                <span className="truncate flex-1 text-muted-foreground hover:text-foreground transition-colors cursor-default">{node.label}</span>
                            </div>
                        )) : (
                           <div className="text-center text-muted-foreground py-12 flex flex-col items-center">
                              <Network className="h-10 w-10 opacity-20 mb-4" />
                              No recognizable AST nodes detected in this snippet.
                           </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
};

type ResultsViewProps = {
  code: string;
  analysisResult: AnalysisResult;
  isHistoric?: boolean;
}

export default function ResultsView({ code, analysisResult, isHistoric = false }: ResultsViewProps) {
    const { toast } = useToast();
    const { firestore, user } = useFirebase();
    const [refactorState, setRefactorState] = useState<RefactorState>({ status: 'idle' });
    const [testGenState, setTestGenState] = useState<TestGenState>({ status: 'idle' });
    
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isThinking, setIsThinking] = useState(false);

    useEffect(() => {
        if (isHistoric || !user || !firestore) {
            return;
        }

        const saveAnalysis = async () => {
            const analysesCollectionRef = collection(firestore, `users/${user.uid}/codeAnalyses`);
            const newDocRef = doc(analysesCollectionRef);
            
            const analysisData = {
                id: newDocRef.id,
                userId: user.uid,
                timestamp: serverTimestamp(),
                technicalDebtScore: analysisResult.score,
                code: code,
                issues: analysisResult.issues,
                explanation: analysisResult.explanation,
                securityVulnerabilities: analysisResult.securityVulnerabilities,
                complexity: analysisResult.complexity,
                walkthrough: analysisResult.walkthrough,
            };
            
            setDocumentNonBlocking(newDocRef, analysisData, { merge: true });
        };

        saveAnalysis();

    }, [isHistoric, user, firestore, code, analysisResult]);

    const handleRefactor = async () => {
      setRefactorState({ status: 'loading' });
      try {
        const result = await refactorCode({ 
          code, 
          analysis: JSON.stringify(analysisResult.issues) 
        });
        setRefactorState({
          status: 'success',
          result: {
            refactoredCode: result.refactoredCode,
            explanation: result.explanation,
          }
        });
      } catch (err: any) {
        setRefactorState({ 
          status: 'error', 
          error: err.message || 'Failed to refactor code.' 
        });
      }
    };

    const handleGenerateTests = async () => {
        setTestGenState({ status: 'loading' });
        try {
            const result = await generateTests({ code });
            setTestGenState({
                status: 'success',
                tests: result.tests
            });
        } catch (err: any) {
            setTestGenState({ status: 'error', error: err.message });
        }
    }

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isThinking) return;

        const userMsg = inputMessage.trim();
        setInputMessage('');
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setIsThinking(true);

        try {
            const response = await askGuardian({
                code,
                question: userMsg,
                context: analysisResult.explanation
            });
            setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        } catch (err: any) {
            toast({
                variant: 'destructive',
                title: 'Chat Error',
                description: err.message || 'Guardian could not respond.'
            });
        } finally {
            setIsThinking(false);
        }
    };

    const severityColor = (severity: string) => {
        switch (severity) {
            case 'Critical': return 'border-red-500/80 text-red-500 bg-red-500/5';
            case 'High': return 'border-destructive/80 text-destructive bg-destructive/5';
            case 'Medium': return 'border-yellow-400/80 text-yellow-400 bg-yellow-400/5';
            case 'Low': return 'border-sky-400/80 text-sky-400 bg-sky-400/5';
            default: return 'border-secondary bg-secondary/5';
        }
    }

    return (
        <div className="mx-auto max-w-7xl perspective-[1200px]">
            <div className="mb-8 flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="font-headline text-3xl font-bold tracking-tight">Analysis Report</h1>
                    <p className="text-muted-foreground">
                        {isHistoric ? "Saved snapshot of code health." : "Live AI audit of your code integrity."}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/analyzer">New Analysis</Link>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5 flex flex-col gap-8 lg:sticky lg:top-24 h-fit">
                    <TiltCard>
                       <Card className="bg-card/70 backdrop-blur-xl border-border/50 shadow-lg shadow-primary/5 h-full">
                           <CardHeader>
                               <div className='flex items-center justify-between'>
                                   <CardTitle className="text-lg flex items-center gap-2">
                                       <FileCode2 className="h-4 w-4" /> Submitted Code
                                   </CardTitle>
                                   <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                                       navigator.clipboard.writeText(code);
                                       toast({ title: "Copied!" });
                                   }}>
                                       <Copy className="h-3 w-3" />
                                   </Button>
                               </div>
                           </CardHeader>
                           <CardContent>
                               <Textarea
                                   readOnly
                                   value={code}
                                   className="min-h-[350px] font-code text-[12px] leading-relaxed bg-background/50 border border-border/50 focus-visible:ring-0 resize-none p-4 rounded-md"
                               />
                           </CardContent>
                       </Card>
                    </TiltCard>
                    <GitCommitSimulator score={analysisResult.score} issuesCount={analysisResult.issues.length} />
                </div>

                <div className="lg:col-span-7 flex flex-col gap-8">
                    <Tabs defaultValue="overview" className="w-full">
                        <TabsList className="flex w-full flex-wrap gap-1 h-auto bg-muted/50 p-1 justify-start">
                            <TabsTrigger value="overview" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <Zap className="h-3 w-3 md:h-4 md:w-4" /> Overview
                            </TabsTrigger>
                            <TabsTrigger value="security" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <ShieldAlert className="h-3 w-3 md:h-4 md:w-4" /> Security
                            </TabsTrigger>
                            <TabsTrigger value="complexity" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <Bot className="h-3 w-3 md:h-4 md:w-4" /> Complexity
                            </TabsTrigger>
                            <TabsTrigger value="benchmark" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <Activity className="h-3 w-3 md:h-4 md:w-4" /> Benchmark
                            </TabsTrigger>
                            <TabsTrigger value="ast" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <Network className="h-3 w-3 md:h-4 md:w-4" /> AST
                            </TabsTrigger>
                            <TabsTrigger value="walkthrough" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <BookOpen className="h-3 w-3 md:h-4 md:w-4" /> Steps
                            </TabsTrigger>
                            <TabsTrigger value="chat" className="flex items-center gap-1 text-[10px] md:text-sm">
                                <MessageSquare className="h-3 w-3 md:h-4 md:w-4" /> Ask
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="overview" className="mt-6 space-y-6">
                            <TiltCard>
                                <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                                    <CardHeader>
                                        <CardTitle className="text-lg">Quality Score</CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex items-center justify-center p-4">
                                        <ScoreChart score={analysisResult.score} />
                                    </CardContent>
                                </Card>
                            </TiltCard>

                            <TiltCard>
                                <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <AlertTriangle className="text-yellow-400 h-5 w-5" /> Identified Issues
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {analysisResult.issues.length > 0 ? (
                                            <Accordion type="single" collapsible className="w-full">
                                                {analysisResult.issues.map((issue, index) => (
                                                    <AccordionItem value={`item-${index}`} key={index} className="border-border/50">
                                                        <AccordionTrigger className="hover:no-underline">
                                                            <div className="flex justify-between items-center w-full pr-4">
                                                                <span className="text-sm">{issue.title}</span>
                                                                <Badge variant="outline" className={cn("text-[10px]", severityColor(issue.severity))}>
                                                                    {issue.severity}
                                                                </Badge>
                                                            </div>
                                                        </AccordionTrigger>
                                                        <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
                                                            {issue.detail}
                                                        </AccordionContent>
                                                    </AccordionItem>
                                                ))}
                                            </Accordion>
                                        ) : (
                                            <div className="text-center py-8">
                                                <CheckCircle className="h-8 w-8 text-accent mx-auto mb-2" />
                                                <p className="text-sm font-medium">No quality issues found.</p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </TiltCard>
                        </TabsContent>

                        <TabsContent value="security" className="mt-6 space-y-6">
                            <TiltCard>
                                <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                                            <ShieldAlert className="h-5 w-5" /> Vulnerability Scan
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {analysisResult.securityVulnerabilities.length > 0 ? (
                                            <div className="space-y-4">
                                                {analysisResult.securityVulnerabilities.map((vuln, index) => (
                                                    <div key={index} className={cn("p-4 rounded-lg bg-background/50 border border-border/50", severityColor(vuln.severity))}>
                                                        <div className="flex justify-between items-start mb-2">
                                                            <h4 className="font-semibold text-sm">{vuln.title}</h4>
                                                            <Badge variant="outline" className={severityColor(vuln.severity)}>{vuln.severity}</Badge>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground mb-3">{vuln.detail}</p>
                                                        <Badge variant="secondary" className="text-[10px]">{vuln.cwe}</Badge>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-12">
                                                <ShieldCheck className="h-12 w-12 text-accent mx-auto mb-4" />
                                                <h3 className="font-semibold">Secure Code</h3>
                                                <p className="text-sm text-muted-foreground">No vulnerabilities detected.</p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </TiltCard>
                        </TabsContent>

                        <TabsContent value="complexity" className="mt-6 space-y-6">
                            <TiltCard>
                                <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                                    <CardHeader>
                                        <CardTitle className="text-lg">Algorithmic Complexity</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {analysisResult.complexity ? (
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-6 rounded-xl bg-primary/5 border border-primary/10 text-center">
                                                    <h4 className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Time</h4>
                                                    <div className="text-3xl font-bold text-primary font-code">{analysisResult.complexity.timeComplexity}</div>
                                                </div>
                                                <div className="p-6 rounded-xl bg-accent/5 border border-accent/10 text-center">
                                                    <h4 className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Space</h4>
                                                    <div className="text-3xl font-bold text-accent font-code">{analysisResult.complexity.spaceComplexity}</div>
                                                </div>
                                                <div className="col-span-2 mt-4 p-4 rounded-lg bg-background/50 text-sm italic text-muted-foreground">
                                                    {analysisResult.complexity.explanation}
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-muted-foreground italic">Complexity analysis not available.</p>
                                        )}
                                    </CardContent>
                                </Card>
                            </TiltCard>
                        </TabsContent>

                        <TabsContent value="benchmark" className="mt-6">
                            <BenchmarkSimulator complexity={analysisResult.complexity} />
                        </TabsContent>
                        
                        <TabsContent value="ast" className="mt-6">
                            <ASTVisualizer code={code} />
                        </TabsContent>

                        <TabsContent value="walkthrough" className="mt-6">
                             <Card className="bg-card/70 backdrop-blur-xl border-border/50">
                                <CardHeader>
                                    <CardTitle className="text-lg">Logic Walkthrough</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                        {analysisResult.walkthrough || "Walkthrough not generated."}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="chat" className="mt-6">
                            <Card className="bg-card/70 backdrop-blur-xl border-border/50 flex flex-col h-[500px]">
                                <CardHeader className="p-4 border-b">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <MessageSquare className="h-5 w-5 text-primary" /> Ask the Guardian
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
                                    <ScrollArea className="flex-1 p-4">
                                        {messages.length === 0 && (
                                            <div className="text-center py-12 text-muted-foreground">
                                                <Bot className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                                <p className="text-sm">Ask me how to optimize a function or fix an issue.</p>
                                            </div>
                                        )}
                                        <div className="space-y-4">
                                            {messages.map((msg, i) => (
                                                <div key={i} className={cn(
                                                    "flex flex-col max-w-[85%] rounded-lg p-3 text-sm",
                                                    msg.role === 'user' 
                                                        ? "ml-auto bg-primary text-primary-foreground" 
                                                        : "bg-muted text-foreground border border-border/50"
                                                )}>
                                                    <span className="text-[10px] uppercase font-bold mb-1 opacity-70">
                                                        {msg.role === 'user' ? 'You' : 'Guardian'}
                                                    </span>
                                                    <div className="whitespace-pre-wrap">{msg.content}</div>
                                                </div>
                                            ))}
                                            {isThinking && (
                                                <div className="flex gap-2 items-center text-primary animate-pulse">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    <span className="text-xs font-medium">Guardian is typing...</span>
                                                </div>
                                            )}
                                        </div>
                                    </ScrollArea>
                                    <div className="p-4 border-t bg-background/50 flex gap-2">
                                        <Input 
                                            placeholder="Ask a question..." 
                                            value={inputMessage} 
                                            onChange={(e) => setInputMessage(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                            className="bg-background border-border/50"
                                        />
                                        <Button size="icon" onClick={handleSendMessage} disabled={isThinking || !inputMessage.trim()}>
                                            <Send className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <TiltCard>
                           <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                               <CardHeader className="p-4">
                                   <CardTitle className="text-sm flex items-center gap-2">
                                       <Wand2 className="h-4 w-4 text-primary" /> Auto-Refactor
                                   </CardTitle>
                               </CardHeader>
                               <CardContent className="p-4 pt-0">
                                   <Button onClick={handleRefactor} disabled={refactorState.status === 'loading'} className="w-full text-xs h-8">
                                       {refactorState.status === 'loading' ? <Loader2 className="animate-spin h-3 w-3" /> : "Improve Code"}
                                   </Button>
                               </CardContent>
                           </Card>
                        </TiltCard>
                        <TiltCard>
                           <Card className="bg-card/70 backdrop-blur-xl border-border/50 h-full">
                               <CardHeader className="p-4">
                                   <CardTitle className="text-sm flex items-center gap-2">
                                       <FlaskConical className="h-4 w-4 text-accent" /> Test Generator
                                   </CardTitle>
                               </CardHeader>
                               <CardContent className="p-4 pt-0">
                                   <Button onClick={handleGenerateTests} disabled={testGenState.status === 'loading'} variant="outline" className="w-full text-xs h-8 border-accent/30 text-accent hover:bg-accent/10">
                                       {testGenState.status === 'loading' ? <Loader2 className="animate-spin h-3 w-3" /> : "Generate Tests"}
                                   </Button>
                               </CardContent>
                           </Card>
                        </TiltCard>
                    </div>

                    <TiltCard>
                       <Card className="bg-primary/5 border-primary/20 h-full">
                           <CardHeader>
                               <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                   <Sparkles className="h-4 w-4 text-primary" /> Guardian's Summary
                               </CardTitle>
                           </CardHeader>
                           <CardContent>
                               <p className="text-sm text-muted-foreground leading-relaxed">
                                   {analysisResult.explanation}
                               </p>
                           </CardContent>
                       </Card>
                    </TiltCard>

                    <Button asChild className="w-full py-6 group">
                        <Link href={`/perfect?code=${encodeURIComponent(code)}`}>
                            <Diamond className="mr-2 h-5 w-5 text-accent animate-pulse group-hover:scale-110 transition-transform" />
                            Reveal the "Perfect" Implementation
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    )
}
