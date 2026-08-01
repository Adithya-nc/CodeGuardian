'use client';

import { useState, useMemo, type FC, useEffect } from 'react';
import type { RefactorState, AnalysisResult, SecurityVulnerability, TestGenState, ChatMessage } from '@/lib/types';
import { AlertTriangle, Bot, CheckCircle, Code, Copy, Diamond, FileCode2, Github, Loader2, Sparkles, Wand2, XCircle, ShieldAlert, Zap, BookOpen, FlaskConical, History as HistoryIcon, ShieldCheck, MessageSquare, Send, Activity, Gauge, GitBranch, Network, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie, Cell, Legend } from 'recharts';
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
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { refactorCode as apiRefactorCode, generateTests as apiGenerateTests, codeChat as apiCodeChat } from '@/lib/api-client';
import { ScrollArea } from '@/components/ui/scroll-area';

import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { TiltCard } from '@/components/tilt-card';
import { motion, AnimatePresence } from "motion/react";
import Editor from "@monaco-editor/react";

const AnimatedScoreRing: FC<{ score: number }> = ({ score }) => {
  const color = score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-500';
  
  return (
    <div className="relative flex items-center justify-center h-48 w-48 mx-auto group">
      <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" className="stroke-muted/20" strokeWidth="6" fill="none" />
        <motion.circle 
          cx="50" cy="50" r="42" 
          className={`stroke-current ${color}`}
          strokeWidth="6" fill="none" strokeLinecap="round"
          initial={{ strokeDasharray: '0 264' }}
          animate={{ strokeDasharray: `${(score / 100) * 264} 264` }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 12px currentColor)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className={`text-5xl font-black font-headline ${color} drop-shadow-2xl group-hover:scale-110 transition-transform`}
        >
          {score}
        </motion.div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mt-1">Health</span>
      </div>
    </div>
  );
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
          if (score >= commitThreshold[0] && (!strictMode || issuesCount === 0)) {
             setStatus('passed');
          } else {
             setStatus('failed');
          }
       }
    }, [commitThreshold, strictMode, score, issuesCount, status]);
  
    return (
      <TiltCard>
        <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent z-0" />
          <CardHeader className="relative z-10">
            <CardTitle className="flex items-center gap-2 text-lg font-headline">
              <Github className="text-primary h-5 w-5" />
              Git Pre-Commit Hook
            </CardTitle>
            <CardDescription>
              Configure threshold rules to simulate a `git commit` hook.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10">
            <div className="space-y-4">
               <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm font-semibold">
                     <Label>Threshold Score</Label>
                     <Badge variant="secondary" className="font-code">{commitThreshold[0]}</Badge>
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
               <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50">
                  <div className="space-y-0.5">
                     <Label className="font-semibold">Strict Mode</Label>
                     <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Fail on any issues</p>
                  </div>
                  <Switch checked={strictMode} onCheckedChange={setStrictMode} />
               </div>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-xl border border-border/50 bg-background/30 p-6 backdrop-blur-md">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-background/80 shadow-inner border border-border/50 transition-all duration-300">
                {status === 'idle' && <Github className="h-8 w-8 text-muted-foreground" />}
                {status === 'checking' && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
                {status === 'passed' && <CheckCircle className="h-8 w-8 text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)] animate-in zoom-in" />}
                {status === 'failed' && <XCircle className="h-8 w-8 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] animate-in zoom-in" />}
              </div>
              
              <div className="text-center h-12 flex items-center justify-center">
                {status === 'checking' && <p className="text-sm font-semibold text-primary animate-pulse">Running analysis...</p>}
                {status === 'passed' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <p className="font-bold text-emerald-400">Commit Successful!</p>
                  </motion.div>
                )}
                {status === 'failed' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <p className="font-bold text-red-500 text-sm">
                       Commit Rejected! {strictMode && issuesCount > 0 ? 'Strict Mode active.' : `Score below ${commitThreshold[0]}.`}
                    </p>
                  </motion.div>
                )}
              </div>
    
              <Button onClick={handleCommit} disabled={status === 'checking'} className="w-full transition-all active:scale-95 font-code">
                git commit -m "feat: upgrade"
              </Button>
            </div>
          </CardContent>
        </Card>
      </TiltCard>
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
    
    const [optimizationMode, setOptimizationMode] = useState("improve");
    const [preserveStyle, setPreserveStyle] = useState(false);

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
                technicalDebtScore: analysisResult.score || 0,
                code: code || '',
                issues: analysisResult.issues || [],
                explanation: analysisResult.explanation || '',
                securityVulnerabilities: analysisResult.securityVulnerabilities || [],
                complexity: analysisResult.complexity || null,
                walkthrough: analysisResult.walkthrough || null,
            };
            
            setDocumentNonBlocking(newDocRef, analysisData, { merge: true });
        };

        saveAnalysis();

    }, [isHistoric, user, firestore, code, analysisResult]);

    const handleRefactor = async () => {
      setRefactorState({ status: 'loading' });
      try {
        const result = await apiRefactorCode(
          code,
          JSON.stringify(analysisResult.issues)
        );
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
            const result = await apiGenerateTests(code);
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
            const response = await apiCodeChat(code, userMsg, analysisResult.explanation, messages.map(m => ({ role: m.role, content: m.content })));
            setMessages(prev => [...prev, { role: 'assistant', content: response.response }]);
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
            case 'Critical': return 'border-red-500/50 text-red-500 bg-red-500/10 shadow-[0_0_10px_rgba(239,68,68,0.2)]';
            case 'High': return 'border-orange-500/50 text-orange-500 bg-orange-500/10 shadow-[0_0_10px_rgba(249,115,22,0.2)]';
            case 'Medium': return 'border-amber-400/50 text-amber-400 bg-amber-400/10 shadow-[0_0_10px_rgba(251,191,36,0.2)]';
            case 'Low': return 'border-sky-400/50 text-sky-400 bg-sky-400/10 shadow-[0_0_10px_rgba(56,189,248,0.2)]';
            default: return 'border-secondary bg-secondary/10';
        }
    }

    return (
        <div className="mx-auto max-w-[1400px] perspective-[1200px] pb-24">
            {/* Background Glow */}
            <div className="fixed inset-0 pointer-events-none z-[0] overflow-hidden">
               <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] mix-blend-screen" />
               <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-accent/10 rounded-full blur-[120px] mix-blend-screen" />
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex items-center justify-between relative z-10">
                <div className="space-y-1">
                    <h1 className="font-headline text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/60">
                        Analysis Report
                    </h1>
                    <p className="text-muted-foreground font-medium text-sm">
                        {isHistoric ? "Saved snapshot of code health." : "Live AI audit of your code integrity."}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Button asChild variant="outline" className="border-border/50 backdrop-blur-md shadow-lg font-semibold rounded-full h-10 px-6 hover:border-primary/50 hover:bg-primary/5 transition-all">
                        <Link href="/analyzer">New Analysis</Link>
                    </Button>
                </div>
            </motion.div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 relative z-10">
                <div className="lg:col-span-5 flex flex-col gap-8 lg:sticky lg:top-24 h-fit">
                    <TiltCard>
                       <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl h-full overflow-hidden flex flex-col relative">
                           <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent z-0 pointer-events-none" />
                           <CardHeader className="border-b border-border/40 bg-background/30 backdrop-blur-md py-4 relative z-10">
                               <div className='flex items-center justify-between'>
                                   <CardTitle className="text-base font-bold flex items-center gap-2 font-headline">
                                       <FileCode2 className="h-4 w-4 text-primary" /> Target Code
                                   </CardTitle>
                                   <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/20 hover:text-primary transition-colors" onClick={() => {
                                       navigator.clipboard.writeText(code);
                                       toast({ title: "Copied!" });
                                   }}>
                                       <Copy className="h-3 w-3" />
                                   </Button>
                               </div>
                           </CardHeader>
                           <CardContent className="p-0 flex-1 relative z-10 min-h-[400px]">
                               <Editor
                                  height="400px"
                                  language="typescript"
                                  theme="vs-dark"
                                  value={code}
                                  options={{
                                     readOnly: true,
                                     minimap: { enabled: false },
                                     fontSize: 13,
                                     fontFamily: '"Fira Code", monospace',
                                     padding: { top: 16, bottom: 16 },
                                     scrollBeyondLastLine: false,
                                     wordWrap: "on",
                                     domReadOnly: true,
                                  }}
                                  className="w-full"
                               />
                           </CardContent>
                       </Card>
                    </TiltCard>
                    <GitCommitSimulator score={analysisResult.score} issuesCount={analysisResult.issues.length} />
                </div>

                <div className="lg:col-span-7 flex flex-col gap-8">
                    <Tabs defaultValue="overview" className="w-full">
                        <TabsList className="flex w-full flex-wrap gap-2 h-auto bg-card/40 backdrop-blur-xl p-2 justify-start rounded-2xl border border-border/40 shadow-xl shadow-black/10">
                            {[
                               { id: 'overview', icon: Zap, label: 'Overview' },
                               { id: 'security', icon: ShieldAlert, label: 'Security' },
                               { id: 'complexity', icon: Bot, label: 'Complexity' },
                               { id: 'walkthrough', icon: BookOpen, label: 'Walkthrough' },
                               { id: 'chat', icon: MessageSquare, label: 'Ask AI' }
                            ].map(tab => (
                               <TabsTrigger 
                                  key={tab.id}
                                  value={tab.id} 
                                  className="flex items-center gap-2 text-[11px] md:text-sm font-semibold py-2 px-4 rounded-xl data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-lg transition-all"
                               >
                                   <tab.icon className="h-3 w-3 md:h-4 md:w-4" /> {tab.label}
                               </TabsTrigger>
                            ))}
                        </TabsList>

                        <div className="mt-8 relative">
                           <TabsContent value="overview" className="m-0 space-y-8 animate-in fade-in zoom-in-95 duration-300">
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                   <TiltCard>
                                       <Card className="bg-card/40 backdrop-blur-2xl border-border/40 overflow-hidden relative shadow-2xl h-full">
                                           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/5 z-0 pointer-events-none" />
                                           <CardHeader className="relative z-10 border-b border-border/20">
                                               <CardTitle className="text-xl font-headline flex items-center gap-2">
                                                  <Activity className="h-5 w-5 text-primary" /> Health Score
                                               </CardTitle>
                                           </CardHeader>
                                           <CardContent className="flex flex-col items-center justify-center p-8 relative z-10 h-[300px]">
                                               <AnimatedScoreRing score={analysisResult.score} />
                                           </CardContent>
                                       </Card>
                                   </TiltCard>
                                   <TiltCard>
                                       <Card className="bg-card/40 backdrop-blur-2xl border-border/40 overflow-hidden relative shadow-2xl h-full">
                                            <div className="absolute inset-0 bg-gradient-to-bl from-accent/10 via-transparent to-primary/5 z-0 pointer-events-none" />
                                            <CardHeader className="relative z-10 border-b border-border/20">
                                               <CardTitle className="text-xl font-headline flex items-center gap-2">
                                                  <Diamond className="h-5 w-5 text-accent" /> Quality Dimensions
                                               </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-4 relative z-10 h-[300px]">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                                                        { subject: 'Security', score: Math.max(0, 100 - (analysisResult.securityVulnerabilities?.length || 0) * 15) },
                                                        { subject: 'Maintainability', score: Math.max(0, analysisResult.score + 5) },
                                                        { subject: 'Reliability', score: Math.max(0, analysisResult.score - (analysisResult.issues.filter(i => (i.severity as string) === 'Critical').length * 20)) },
                                                        { subject: 'Performance', score: analysisResult.complexity?.timeComplexity.includes('1') || analysisResult.complexity?.timeComplexity.includes('log') ? 95 : 70 },
                                                        { subject: 'Complexity', score: analysisResult.complexity?.spaceComplexity.includes('1') ? 90 : 60 }
                                                    ]}>
                                                        <PolarGrid stroke="hsla(var(--muted-foreground), 0.2)" />
                                                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--foreground))', fontSize: 10, fontWeight: 'bold' }} />
                                                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                                        <Radar name="Quality" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} style={{ filter: 'drop-shadow(0 0 10px rgba(var(--primary-rgb), 0.5))' }} />
                                                    </RadarChart>
                                                </ResponsiveContainer>
                                            </CardContent>
                                       </Card>
                                   </TiltCard>
                               </div>

                               <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                   <div className="md:col-span-1">
                                        <TiltCard>
                                            <Card className="bg-card/40 backdrop-blur-2xl border-border/40 overflow-hidden relative shadow-2xl h-full min-h-[350px]">
                                                <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent z-0 pointer-events-none" />
                                                <CardHeader className="relative z-10 border-b border-border/20">
                                                    <CardTitle className="text-xl font-headline flex items-center gap-2">
                                                        <AlertTriangle className="text-amber-400 h-5 w-5" /> Severity Breakdown
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="p-4 relative z-10 h-[280px] flex items-center justify-center">
                                                    {analysisResult.issues.length > 0 ? (
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <PieChart>
                                                                <Pie
                                                                    data={[
                                                                        { name: 'Critical', value: analysisResult.issues.filter(i => (i.severity as string) === 'Critical').length, color: '#ef4444' },
                                                                        { name: 'High', value: analysisResult.issues.filter(i => (i.severity as string) === 'High').length, color: '#f97316' },
                                                                        { name: 'Medium', value: analysisResult.issues.filter(i => (i.severity as string) === 'Medium').length, color: '#fbbf24' },
                                                                        { name: 'Low', value: analysisResult.issues.filter(i => (i.severity as string) === 'Low').length, color: '#38bdf8' }
                                                                    ].filter(d => d.value > 0)}
                                                                    cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value"
                                                                >
                                                                    {[{ name: 'Critical', value: analysisResult.issues.filter(i => (i.severity as string) === 'Critical').length, color: '#ef4444' },
                                                                        { name: 'High', value: analysisResult.issues.filter(i => (i.severity as string) === 'High').length, color: '#f97316' },
                                                                        { name: 'Medium', value: analysisResult.issues.filter(i => (i.severity as string) === 'Medium').length, color: '#fbbf24' },
                                                                        { name: 'Low', value: analysisResult.issues.filter(i => (i.severity as string) === 'Low').length, color: '#38bdf8' }
                                                                    ].filter(d => d.value > 0).map((entry, index) => (
                                                                        <Cell key={`cell-${index}`} fill={entry.color} style={{ filter: `drop-shadow(0 0 8px ${entry.color})` }} />
                                                                    ))}
                                                                </Pie>
                                                                <RechartsTooltip contentStyle={{ backgroundColor: 'hsla(var(--card), 0.9)', backdropFilter: 'blur(10px)', borderColor: 'hsl(var(--border))', borderRadius: '12px' }} itemStyle={{ fontWeight: 'bold' }} />
                                                                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                                                            </PieChart>
                                                        </ResponsiveContainer>
                                                    ) : (
                                                        <div className="flex flex-col items-center justify-center text-muted-foreground h-full opacity-50">
                                                            <CheckCircle className="h-10 w-10 mb-2" />
                                                            <span className="text-sm font-bold">No Issues Found</span>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </TiltCard>
                                   </div>
                                   <div className="md:col-span-2">
                                       <TiltCard>
                                           <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative z-10 h-full">
                                               <CardHeader className="border-b border-border/20">
                                                   <CardTitle className="text-xl font-headline flex items-center gap-2">
                                                       <FileCode2 className="text-primary h-5 w-5" /> Identified Issues
                                                       <Badge className="ml-auto bg-background/50 text-foreground border-border/50">{analysisResult.issues.length}</Badge>
                                                   </CardTitle>
                                               </CardHeader>
                                               <CardContent className="p-6">
                                                   {analysisResult.issues.length > 0 ? (
                                                       <Accordion type="single" collapsible className="w-full space-y-4">
                                                           {analysisResult.issues.map((issue, index) => (
                                                               <AccordionItem value={`item-${index}`} key={index} className="border border-border/40 rounded-xl bg-background/30 backdrop-blur-md overflow-hidden shadow-sm data-[state=open]:shadow-md data-[state=open]:border-primary/30 transition-all px-4">
                                                                   <AccordionTrigger className="hover:no-underline py-4">
                                                                       <div className="flex justify-between items-center w-full pr-4 gap-4">
                                                                           <span className="text-sm font-semibold text-left">{issue.title}</span>
                                                                           <Badge variant="outline" className={cn("text-[10px] font-bold uppercase tracking-wider whitespace-nowrap", severityColor(issue.severity))}>
                                                                               {issue.severity}
                                                                           </Badge>
                                                                       </div>
                                                                   </AccordionTrigger>
                                                                   <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4 pt-2">
                                                                       {issue.detail}
                                                                   </AccordionContent>
                                                               </AccordionItem>
                                                           ))}
                                                       </Accordion>
                                                   ) : (
                                                       <div className="text-center py-12">
                                                           <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 mb-4 shadow-[0_0_30px_rgba(52,211,153,0.2)]">
                                                              <CheckCircle className="h-8 w-8 text-emerald-400" />
                                                           </div>
                                                           <h3 className="text-lg font-bold">Pristine Code</h3>
                                                           <p className="text-sm text-muted-foreground mt-1">No quality issues found during analysis.</p>
                                                       </div>
                                                   )}
                                               </CardContent>
                                           </Card>
                                       </TiltCard>
                                   </div>
                               </div>
                           </TabsContent>

                           <TabsContent value="security" className="m-0 space-y-8 animate-in fade-in zoom-in-95 duration-300">
                               <TiltCard>
                                   <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden">
                                       <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-transparent z-0 pointer-events-none" />
                                       <CardHeader className="border-b border-border/20 relative z-10">
                                           <CardTitle className="text-xl font-headline flex items-center gap-2 text-red-400">
                                               <ShieldAlert className="h-5 w-5" /> Vulnerability Scan
                                               <Badge className="ml-auto bg-red-500/10 text-red-400 border-red-500/30">{analysisResult.securityVulnerabilities.length}</Badge>
                                           </CardTitle>
                                       </CardHeader>
                                       <CardContent className="p-6 relative z-10">
                                           {analysisResult.securityVulnerabilities.length > 0 ? (
                                               <div className="space-y-4">
                                                   {analysisResult.securityVulnerabilities.map((vuln, index) => (
                                                       <motion.div 
                                                          initial={{ opacity: 0, y: 10 }}
                                                          animate={{ opacity: 1, y: 0 }}
                                                          transition={{ delay: index * 0.1 }}
                                                          key={index} className={cn("p-5 rounded-xl bg-background/60 backdrop-blur-md border hover:-translate-y-1 transition-transform duration-300", severityColor(vuln.severity))}
                                                       >
                                                           <div className="flex justify-between items-start mb-3">
                                                               <h4 className="font-bold text-base">{vuln.title}</h4>
                                                               <Badge variant="outline" className={cn("font-black tracking-widest", severityColor(vuln.severity))}>{vuln.severity}</Badge>
                                                           </div>
                                                           <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{vuln.detail}</p>
                                                           <Badge variant="secondary" className="text-[10px] font-code bg-background border-border/50">{vuln.cwe}</Badge>
                                                       </motion.div>
                                                   ))}
                                               </div>
                                           ) : (
                                               <div className="text-center py-16">
                                                   <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10 mb-6 shadow-[0_0_40px_rgba(52,211,153,0.3)]">
                                                      <ShieldCheck className="h-10 w-10 text-emerald-400" />
                                                   </div>
                                                   <h3 className="text-2xl font-bold font-headline text-emerald-400">Secure Architecture</h3>
                                                   <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">Zero vulnerabilities detected. Your implementation follows security best practices.</p>
                                               </div>
                                           )}
                                       </CardContent>
                                   </Card>
                               </TiltCard>
                           </TabsContent>

                           <TabsContent value="complexity" className="m-0 space-y-8 animate-in fade-in zoom-in-95 duration-300">
                               <TiltCard>
                                   <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden">
                                       <div className="absolute inset-0 bg-gradient-to-tr from-accent/5 via-transparent to-primary/5 z-0 pointer-events-none" />
                                       <CardHeader className="border-b border-border/20 relative z-10">
                                           <CardTitle className="text-xl font-headline flex items-center gap-2">
                                              <Bot className="h-5 w-5 text-accent" /> Algorithmic Complexity
                                           </CardTitle>
                                       </CardHeader>
                                       <CardContent className="p-6 relative z-10">
                                           {analysisResult.complexity ? (
                                               <div className="grid grid-cols-2 gap-6">
                                                   <div className="p-8 rounded-2xl bg-primary/10 border border-primary/20 text-center shadow-[0_0_30px_rgba(var(--primary-rgb),0.1)] group hover:bg-primary/20 transition-colors">
                                                       <h4 className="text-xs font-bold text-primary mb-2 uppercase tracking-[0.2em]">Time</h4>
                                                       <div className="text-5xl font-black text-primary font-code group-hover:scale-110 transition-transform">{analysisResult.complexity.timeComplexity}</div>
                                                   </div>
                                                   <div className="p-8 rounded-2xl bg-accent/10 border border-accent/20 text-center shadow-[0_0_30px_rgba(var(--accent-rgb),0.1)] group hover:bg-accent/20 transition-colors">
                                                       <h4 className="text-xs font-bold text-accent mb-2 uppercase tracking-[0.2em]">Space</h4>
                                                       <div className="text-5xl font-black text-accent font-code group-hover:scale-110 transition-transform">{analysisResult.complexity.spaceComplexity}</div>
                                                   </div>
                                                   <div className="col-span-2 mt-2 p-6 rounded-xl bg-background/50 border border-border/40 text-sm leading-relaxed text-muted-foreground backdrop-blur-md">
                                                       <span className="font-semibold text-foreground mr-2">Analysis:</span>
                                                       {analysisResult.complexity.explanation}
                                                   </div>
                                               </div>
                                           ) : (
                                               <div className="py-12 text-center text-muted-foreground">
                                                  <Bot className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                                  <p className="italic">Complexity analysis not available for this language or snippet.</p>
                                               </div>
                                           )}
                                       </CardContent>
                                   </Card>
                               </TiltCard>
                           </TabsContent>

                           <TabsContent value="walkthrough" className="m-0 animate-in fade-in zoom-in-95 duration-300">
                                <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative">
                                   <CardHeader className="border-b border-border/20">
                                       <CardTitle className="text-xl font-headline flex items-center gap-2">
                                          <BookOpen className="h-5 w-5 text-sky-400" /> Logic Walkthrough
                                       </CardTitle>
                                   </CardHeader>
                                   <CardContent className="p-8">
                                       <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                           {analysisResult.walkthrough || "Walkthrough not generated."}
                                       </div>
                                   </CardContent>
                               </Card>
                           </TabsContent>

                           <TabsContent value="chat" className="m-0 animate-in fade-in zoom-in-95 duration-300">
                               <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl flex flex-col h-[600px] relative overflow-hidden">
                                   <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent z-0 pointer-events-none" />
                                   <CardHeader className="p-5 border-b border-border/30 bg-background/30 backdrop-blur-md relative z-10">
                                       <CardTitle className="text-xl font-headline flex items-center gap-2">
                                           <MessageSquare className="h-5 w-5 text-primary" /> Ask the Guardian
                                       </CardTitle>
                                   </CardHeader>
                                   <CardContent className="flex-1 overflow-hidden p-0 flex flex-col relative z-10">
                                       <ScrollArea className="flex-1 p-6">
                                           {messages.length === 0 && (
                                               <div className="text-center py-24 text-muted-foreground flex flex-col items-center">
                                                   <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(var(--primary-rgb),0.2)]">
                                                      <Bot className="h-10 w-10 text-primary" />
                                                   </div>
                                                   <h3 className="text-lg font-bold text-foreground mb-2">How can I help?</h3>
                                                   <p className="text-sm max-w-sm">Ask me to explain a specific line, suggest an optimization, or rewrite a function.</p>
                                               </div>
                                           )}
                                           <div className="space-y-6">
                                               {messages.map((msg, i) => (
                                                   <motion.div 
                                                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                                      key={i} className={cn(
                                                       "flex flex-col max-w-[85%] rounded-2xl p-4 text-sm shadow-md",
                                                       msg.role === 'user' 
                                                           ? "ml-auto bg-primary text-primary-foreground rounded-tr-sm" 
                                                           : "bg-background/80 backdrop-blur-md text-foreground border border-border/50 rounded-tl-sm"
                                                   )}>
                                                       <span className="text-[10px] uppercase font-black tracking-widest mb-2 opacity-70">
                                                           {msg.role === 'user' ? 'You' : 'Guardian'}
                                                       </span>
                                                       <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                                                   </motion.div>
                                               ))}
                                               {isThinking && (
                                                   <div className="flex gap-3 items-center text-primary bg-background/50 backdrop-blur-sm p-4 rounded-2xl rounded-tl-sm w-fit border border-border/50">
                                                       <Loader2 className="h-4 w-4 animate-spin" />
                                                       <span className="text-sm font-semibold animate-pulse">Guardian is typing...</span>
                                                   </div>
                                               )}
                                           </div>
                                       </ScrollArea>
                                       <div className="p-4 border-t border-border/40 bg-background/40 backdrop-blur-xl flex gap-3">
                                           <Input 
                                               placeholder="Type your question..." 
                                               value={inputMessage} 
                                               onChange={(e) => setInputMessage(e.target.value)}
                                               onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                               className="bg-background/80 border-border/50 h-12 rounded-xl focus-visible:ring-primary shadow-inner"
                                           />
                                           <Button size="icon" onClick={handleSendMessage} disabled={isThinking || !inputMessage.trim()} className="h-12 w-12 rounded-xl shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
                                               <Send className="h-5 w-5" />
                                           </Button>
                                       </div>
                                   </CardContent>
                               </Card>
                           </TabsContent>
                        </div>
                    </Tabs>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                        <TiltCard>
                           <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-xl h-full relative overflow-hidden group">
                               <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                               <CardHeader className="p-5 border-b border-border/20">
                                   <CardTitle className="text-base font-headline flex items-center gap-2">
                                       <Wand2 className="h-5 w-5 text-primary" /> Auto-Refactor
                                   </CardTitle>
                               </CardHeader>
                               <CardContent className="p-5">
                                   <Button onClick={handleRefactor} disabled={refactorState.status === 'loading'} className="w-full font-bold h-10 shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform">
                                       {refactorState.status === 'loading' ? <Loader2 className="animate-spin h-4 w-4" /> : "Improve Code Now"}
                                   </Button>
                               </CardContent>
                           </Card>
                        </TiltCard>
                        <TiltCard>
                           <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-xl h-full relative overflow-hidden group">
                               <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                               <CardHeader className="p-5 border-b border-border/20">
                                   <CardTitle className="text-base font-headline flex items-center gap-2">
                                       <FlaskConical className="h-5 w-5 text-accent" /> Test Generator
                                   </CardTitle>
                               </CardHeader>
                               <CardContent className="p-5">
                                   <Button onClick={handleGenerateTests} disabled={testGenState.status === 'loading'} variant="outline" className="w-full font-bold h-10 border-accent/40 text-accent hover:bg-accent/10 hover:border-accent hover:scale-[1.02] transition-all">
                                       {testGenState.status === 'loading' ? <Loader2 className="animate-spin h-4 w-4" /> : "Generate Unit Tests"}
                                   </Button>
                               </CardContent>
                           </Card>
                        </TiltCard>
                    </div>

                    <TiltCard>
                       <Card className="bg-gradient-to-br from-primary/10 to-accent/5 border-primary/30 shadow-[0_0_50px_rgba(var(--primary-rgb),0.15)] h-full overflow-hidden mt-4">
                           <CardHeader className="pb-4">
                               <CardTitle className="text-lg font-headline font-black flex items-center gap-2">
                                   <Sparkles className="h-5 w-5 text-primary" /> AI Perfect Code Engine
                               </CardTitle>
                           </CardHeader>
                           <CardContent className="space-y-6">
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-background/50 p-6 rounded-2xl border border-border/30 backdrop-blur-md">
                                   <div className="space-y-3">
                                       <Label htmlFor="mode-select" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Optimization Engine</Label>
                                       <select 
                                          id="mode-select"
                                          value={optimizationMode} 
                                          onChange={e => setOptimizationMode(e.target.value)}
                                          className="flex h-11 w-full items-center justify-between rounded-xl border border-input bg-background/80 px-4 py-2 text-sm font-semibold shadow-inner focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer hover:border-primary/50"
                                       >
                                           <option value="fix_only">Minimal (Fix Issues Only)</option>
                                           <option value="improve">Standard (Improve & Clean)</option>
                                           <option value="professional">Enterprise (Total Rewrite)</option>
                                       </select>
                                   </div>
                                   <div className="flex items-center justify-between">
                                       <div className="space-y-1">
                                           <Label htmlFor="preserve-style" className="text-sm font-bold">Preserve Code Style</Label>
                                           <p className="text-xs text-muted-foreground max-w-[200px] leading-relaxed">
                                               Maintain your original formatting, naming conventions, and indentation patterns.
                                           </p>
                                       </div>
                                       <Switch 
                                          id="preserve-style" 
                                          checked={preserveStyle}
                                          onCheckedChange={setPreserveStyle}
                                          className="data-[state=checked]:bg-primary shadow-lg"
                                       />
                                   </div>
                               </div>

                               <Button asChild className="w-full py-8 group h-16 rounded-2xl bg-gradient-to-r from-primary to-accent text-primary-foreground hover:scale-[1.02] transition-all overflow-hidden relative shadow-[0_0_40px_rgba(var(--primary-rgb),0.5)] border border-primary-foreground/20">
                                   <Link href={`/perfect?code=${encodeURIComponent(code)}&mode=${optimizationMode}&preserveStyle=${preserveStyle}`}>
                                       <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                                       <Diamond className="mr-3 h-6 w-6 text-accent group-hover:scale-125 transition-transform duration-300" />
                                       <span className="text-lg font-black tracking-wide">Generate Perfect Code</span>
                                   </Link>
                               </Button>
                           </CardContent>
                       </Card>
                    </TiltCard>
                </div>
            </div>
        </div>
    )
}
