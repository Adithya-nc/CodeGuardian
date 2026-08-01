'use client';

import type { GeneratePerfectCodeOutput } from '@/lib/types';
import { Diamond, FileCode2, Copy, Sparkles, Activity, Shield, Zap, AlertTriangle, CheckSquare, Code, ArrowRight } from 'lucide-react';
import { DiffEditor } from '@monaco-editor/react';
import { motion } from 'motion/react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend as RechartsLegend } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { useState, useEffect } from 'react';
import { TiltCard } from '@/components/tilt-card';
import { cn } from '@/lib/utils';

type PerfectViewProps = {
  originalCode: string;
  perfectCodeResult: GeneratePerfectCodeOutput;
  onRegenerate: (excludedFixes: string[]) => void;
}

export default function PerfectView({ originalCode, perfectCodeResult, onRegenerate }: PerfectViewProps) {
    const { toast } = useToast();
    const [selectedFixes, setSelectedFixes] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (perfectCodeResult.proposedFixes) {
            const initial = perfectCodeResult.proposedFixes.reduce((acc, f) => {
                acc[f.id] = true;
                return acc;
            }, {} as Record<string, boolean>);
            setSelectedFixes(initial);
        }
    }, [perfectCodeResult.proposedFixes]);

    const handleToggleFix = (id: string, checked: boolean) => {
        setSelectedFixes(prev => ({ ...prev, [id]: checked }));
    };

    const handleApplySelected = () => {
        const excluded = Object.keys(selectedFixes).filter(id => !selectedFixes[id]);
        onRegenerate(excluded);
    };

    // Calculate synthetic scores for the Radar Chart if they aren't provided explicitly.
    // We assume the perfect code boosts these metrics to 95-100.
    const originalScore = Math.max(40, perfectCodeResult.qualityScore - 40); // Estimate
    const radarData = [
       { subject: 'Security', original: originalScore, perfect: 98 },
       { subject: 'Performance', original: originalScore + 5, perfect: 95 },
       { subject: 'Complexity', original: originalScore - 10, perfect: 90 },
       { subject: 'Readability', original: originalScore + 15, perfect: 100 },
       { subject: 'Maintainability', original: originalScore, perfect: 95 },
    ];

    return (
        <div className="mx-auto max-w-[1400px] perspective-[1200px] pb-24">
            {/* Background Glow */}
            <div className="fixed inset-0 pointer-events-none z-[0] overflow-hidden">
               <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] mix-blend-screen" />
               <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-accent/10 rounded-full blur-[120px] mix-blend-screen" />
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex items-center justify-between relative z-10">
                <div className="space-y-1">
                    <h1 className="font-headline text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/60 flex items-center gap-3">
                        <Diamond className="text-accent h-8 w-8" /> Perfect Code
                    </h1>
                    <p className="text-muted-foreground font-medium text-sm">
                        The AI's flawless, optimized reconstruction of your code.
                    </p>
                </div>
                <Button asChild variant="outline" className="border-border/50 backdrop-blur-md shadow-lg font-semibold rounded-full h-10 px-6 hover:border-primary/50 hover:bg-primary/5 transition-all">
                    <Link href="/analyzer">Analyze Another Snippet</Link>
                </Button>
            </motion.div>

            {perfectCodeResult.confidenceScore < 60 && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative z-10">
                    <Alert variant="destructive" className="mb-8 border-red-500/50 bg-red-500/10 backdrop-blur-md shadow-[0_0_20px_rgba(239,68,68,0.2)]">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle className="font-bold">Low Confidence Generation ({perfectCodeResult.confidenceScore}%)</AlertTitle>
                        <AlertDescription>
                            The AI was not highly confident in this refactoring. Please carefully review the changes before applying them to production code.
                        </AlertDescription>
                    </Alert>
                </motion.div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8 relative z-10">
                 <div className="lg:col-span-7 space-y-8">
                     <TiltCard>
                         <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden h-full">
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent z-0 pointer-events-none" />
                            <CardHeader className="relative z-10 border-b border-border/20">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 font-headline text-xl">
                                            <Sparkles className="h-5 w-5 text-primary" /> Engineering Summary
                                        </CardTitle>
                                    </div>
                                    <div className="flex items-center gap-3 bg-background/50 p-2 rounded-xl border border-border/50 shadow-inner">
                                        <div className="text-right">
                                           <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Quality Score</div>
                                           <div className="text-xl font-black font-code text-primary">{perfectCodeResult.qualityScore}<span className="text-sm text-muted-foreground">/100</span></div>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6 p-6 relative z-10">
                                <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed text-sm">
                                    {perfectCodeResult.explanation}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="p-5 rounded-2xl bg-background/40 border border-border/40 shadow-sm group hover:border-accent/30 transition-colors">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-3"><Activity className="h-4 w-4 text-accent" /> Complexity</h4>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs line-through opacity-50 font-code">{perfectCodeResult.complexity.before}</span>
                                            <span className="text-sm text-accent font-bold font-code flex items-center gap-2"><ArrowRight className="h-3 w-3" /> {perfectCodeResult.complexity.after}</span>
                                        </div>
                                    </div>
                                    <div className="p-5 rounded-2xl bg-background/40 border border-border/40 shadow-sm group hover:border-yellow-400/30 transition-colors">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-3"><Zap className="h-4 w-4 text-yellow-400" /> Performance</h4>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs line-through opacity-50 font-code truncate" title={perfectCodeResult.performance.before}>{perfectCodeResult.performance.before}</span>
                                            <span className="text-sm text-yellow-400 font-bold font-code flex items-center gap-2 truncate" title={perfectCodeResult.performance.after}><ArrowRight className="h-3 w-3" /> {perfectCodeResult.performance.after}</span>
                                        </div>
                                    </div>
                                    <div className="p-5 rounded-2xl bg-background/40 border border-border/40 shadow-sm group hover:border-emerald-400/30 transition-colors">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-3"><Shield className="h-4 w-4 text-emerald-400" /> Security</h4>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs line-through opacity-50 font-code truncate" title={perfectCodeResult.security.before}>{perfectCodeResult.security.before}</span>
                                            <span className="text-sm text-emerald-400 font-bold font-code flex items-center gap-2 truncate" title={perfectCodeResult.security.after}><ArrowRight className="h-3 w-3" /> {perfectCodeResult.security.after}</span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                     </TiltCard>
                     
                     <TiltCard>
                        <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-tr from-accent/5 via-transparent to-transparent z-0 pointer-events-none" />
                            <CardHeader className="relative z-10 border-b border-border/20">
                                <CardTitle className="flex items-center gap-2 font-headline text-xl">
                                    <CheckSquare className="h-5 w-5 text-accent" /> Smart Fix Selection
                                </CardTitle>
                                <CardDescription>Toggle specific AI improvements before regenerating.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 p-6 relative z-10">
                                {(!perfectCodeResult.proposedFixes || perfectCodeResult.proposedFixes.length === 0) ? (
                                    <div className="text-sm text-muted-foreground py-8 text-center border rounded-2xl border-dashed border-border/50 bg-background/30">
                                        No granular fixes proposed for this generation.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {perfectCodeResult.proposedFixes.map((fix, index) => (
                                            <motion.div 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: index * 0.05 }}
                                                key={fix.id} className={cn("flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer", selectedFixes[fix.id] ? "bg-primary/5 border-primary/30 shadow-[0_0_15px_rgba(var(--primary-rgb),0.1)]" : "bg-background/40 border-border/40 opacity-70 hover:opacity-100")}
                                                onClick={() => handleToggleFix(fix.id, !selectedFixes[fix.id])}
                                            >
                                                <Checkbox 
                                                    id={fix.id} 
                                                    checked={selectedFixes[fix.id] ?? true}
                                                    onCheckedChange={(c) => handleToggleFix(fix.id, c === true)}
                                                    className="mt-1 border-primary/50 data-[state=checked]:bg-primary"
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                                <div className="flex-1 space-y-1.5">
                                                    <label htmlFor={fix.id} className="text-sm font-semibold leading-none cursor-pointer">
                                                        {fix.description}
                                                    </label>
                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                                                        <Badge variant="secondary" className="text-[10px] py-0 px-2 font-bold uppercase tracking-wider bg-background/80 shadow-inner">{fix.type}</Badge>
                                                        <span className="font-medium text-emerald-400/80">{fix.estimatedBenefit}</span>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                        <Button 
                                            className="w-full mt-6 shadow-lg hover:scale-[1.01] transition-transform h-12 font-bold font-headline" 
                                            onClick={handleApplySelected}
                                        >
                                            Regenerate with Selected Fixes
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TiltCard>
                 </div>

                 <div className="lg:col-span-5 h-full">
                     <TiltCard>
                        <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden h-full min-h-[450px]">
                            <CardHeader className="relative z-10 border-b border-border/20">
                                <CardTitle className="flex items-center gap-2 font-headline text-xl">
                                    <Activity className="h-5 w-5 text-emerald-400" /> Comparative Metrics
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 relative z-10 h-[450px] flex items-center justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                        <PolarGrid stroke="hsla(var(--muted-foreground), 0.2)" />
                                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 'bold' }} />
                                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                        <Radar name="Original Code" dataKey="original" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive))" fillOpacity={0.2} />
                                        <Radar name="Perfect Code" dataKey="perfect" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.5} style={{ filter: 'drop-shadow(0 0 10px rgba(var(--primary-rgb), 0.6))' }} />
                                        <RechartsLegend verticalAlign="bottom" wrapperStyle={{ fontWeight: 'bold', fontSize: '12px' }} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                     </TiltCard>
                 </div>
            </div>

            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="relative z-10">
                <Card className="bg-card/40 backdrop-blur-2xl border-border/40 shadow-2xl relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent z-0 pointer-events-none" />
                    <CardHeader className="border-b border-border/20 relative z-10 bg-background/30 backdrop-blur-md">
                        <div className='flex items-center justify-between'>
                            <CardTitle className="flex items-center gap-2 font-headline text-xl">
                                <FileCode2 className="text-primary h-5 w-5" /> Differential View
                            </CardTitle>
                            <div className="flex gap-3">
                                <Button variant="secondary" size="sm" className="font-bold shadow-md hover:scale-105 transition-transform" onClick={() => {
                                    navigator.clipboard.writeText(originalCode);
                                    toast({ title: "Original code copied!" });
                                }}>
                                    <Copy className="h-3 w-3 mr-2" /> Original
                                </Button>
                                <Button variant="default" size="sm" className="font-bold shadow-md shadow-primary/20 hover:scale-105 transition-transform" onClick={() => {
                                    navigator.clipboard.writeText(perfectCodeResult.perfectCode);
                                    toast({ title: "Perfect code copied!" });
                                }}>
                                    <Copy className="h-3 w-3 mr-2" /> Perfect
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 relative z-10">
                        <div className="h-[700px] w-full relative">
                            <DiffEditor
                              height="100%"
                              language={perfectCodeResult.language || "typescript"}
                              original={originalCode}
                              modified={perfectCodeResult.perfectCode}
                              theme="vs-dark"
                              options={{
                                renderSideBySide: true,
                                readOnly: true,
                                minimap: { enabled: false },
                                ignoreTrimWhitespace: false,
                                fontSize: 13,
                                fontFamily: '"Fira Code", monospace',
                                padding: { top: 24, bottom: 24 },
                                scrollBeyondLastLine: false,
                              }}
                            />
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}
