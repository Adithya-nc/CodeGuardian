'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { codeSchema, type AnalysisResult } from '@/lib/types';
import ResultsView from './results-view';
import { Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { runFullAnalysis } from '@/lib/api-client';

export default function ResultsPage() {
    return (
        <Suspense fallback={
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-7xl flex flex-col items-center justify-center gap-4 text-center min-h-[400px]">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <h2 className="text-xl font-semibold">Loading CodeGuardian...</h2>
                </div>
            </main>
        }>
            <ResultsContent />
        </Suspense>
    );
}

function ResultsContent() {
    const searchParams = useSearchParams();
    const code = searchParams.get('code') || '';

    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        if (!code) return;

        const validation = codeSchema.safeParse(code);
        if (!validation.success) {
            setError("Invalid code provided.");
            return;
        }

        const performAnalysis = async (validatedCode: string) => {
            setIsAnalyzing(true);
            setError(null);
            try {
                // Use Python/Groq backend — no Firebase AI dependency
                const result = await runFullAnalysis(validatedCode);
                setAnalysisResult(result);
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : "An unexpected error occurred during analysis.";
                setError(msg);
            } finally {
                setIsAnalyzing(false);
            }
        };

        performAnalysis(validation.data);
    }, [code]);

    const handleRetry = () => window.location.reload();

    if (!code) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-3xl">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Invalid Input</AlertTitle>
                        <AlertDescription>No code was provided for analysis. Please go back to the analyzer.</AlertDescription>
                    </Alert>
                </div>
            </main>
        );
    }

    if (isAnalyzing) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <LoadingState />
            </main>
        );
    }

    if (error) {
        const isBackendDown = error.toLowerCase().includes('fetch') || error.toLowerCase().includes('network') || error.toLowerCase().includes('offline');
        return (
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-3xl">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>{isBackendDown ? "Backend Offline" : "Analysis Failed"}</AlertTitle>
                        <AlertDescription className="space-y-4">
                            <p className="font-semibold">
                                {isBackendDown
                                    ? "The CodeGuardian backend is not running. Start it with: cd backend && uvicorn main:app --reload"
                                    : "An error occurred during the analysis process."}
                            </p>
                            <code className="text-xs block mt-2 bg-background/50 p-2 rounded">{error}</code>
                            <Button onClick={handleRetry} variant="outline" size="sm">
                                <RefreshCw className="mr-2 h-3 w-3" /> Try Again
                            </Button>
                        </AlertDescription>
                    </Alert>
                </div>
            </main>
        );
    }

    if (!analysisResult) return null;

    return (
        <main className="flex-1 p-4 md:p-8">
            <ResultsView code={code} analysisResult={analysisResult} />
        </main>
    );
}

function LoadingState() {
    const stages = ['Security Scan', 'Code Quality', 'Complexity', 'AI Insights'];
    const [activeStage, setActiveStage] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveStage(prev => (prev + 1) % stages.length);
        }, 800);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="mx-auto max-w-7xl">
            <div className="flex flex-col items-center justify-center gap-6 p-12 text-center min-h-[500px] bg-card/70 backdrop-blur-xl border border-border/50 rounded-xl">
                <div className="relative">
                    <Loader2 className="h-16 w-16 animate-spin text-primary" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-4 w-4 bg-primary rounded-full animate-pulse" />
                    </div>
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-primary">Guardian is Thinking...</h2>
                    <p className="max-w-md mt-2 text-muted-foreground">
                        Running multi-dimensional AI analysis using Groq · Llama 3.3 70B
                    </p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-2xl mt-4">
                    {stages.map((task, i) => (
                        <div key={task} className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-all duration-300 ${
                            i === activeStage
                                ? 'bg-primary/10 border-primary/40'
                                : i < activeStage
                                    ? 'bg-accent/10 border-accent/30'
                                    : 'bg-background/50 border-border/50'
                        }`}>
                            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ${
                                        i < activeStage ? 'bg-accent w-full' : i === activeStage ? 'bg-primary w-1/2 animate-pulse' : 'bg-muted w-0'
                                    }`}
                                />
                            </div>
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">{task}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
