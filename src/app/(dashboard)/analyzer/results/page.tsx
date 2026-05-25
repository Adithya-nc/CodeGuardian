'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { codeSchema, type AnalysisResult } from '@/lib/types';
import ResultsView from './results-view';
import { Loader2, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { analyzeCodeQuality } from '@/ai/flows/analyze-code-quality';
import { generateCodeExplanations } from '@/ai/flows/generate-code-explanations';
import { securityAnalysis } from '@/ai/flows/security-analysis';
import { analyzeComplexity } from '@/ai/flows/analyze-complexity';
import { generateWalkthrough } from '@/ai/flows/generate-walkthrough';
import { useUser } from '@/firebase';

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
    const router = useRouter();
    const searchParams = useSearchParams();
    const code = searchParams.get('code') || '';
    const { user, isUserLoading, userError } = useUser();
    
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        if (!code || isUserLoading || !user) return;

        const validation = codeSchema.safeParse(code);
        if (!validation.success) {
            setError("Invalid code provided.");
            return;
        }

        const performAnalysis = async (validatedCode: string) => {
            setIsAnalyzing(true);
            setError(null);
            try {
                // Perform multi-dimensional analysis in parallel
                const [qualityResult, securityResult, complexityResult, walkthroughResult] = await Promise.all([
                    analyzeCodeQuality({ code: validatedCode }),
                    securityAnalysis({ code: validatedCode }),
                    analyzeComplexity({ code: validatedCode }),
                    generateWalkthrough({ code: validatedCode }),
                ]);

                const issues = qualityResult.issues;
                const score = qualityResult.score;
                const securityVulnerabilities = securityResult.vulnerabilities;

                let explanation = 'Excellent work! The code appears to be clean and secure.';
                if (issues.length > 0 || securityVulnerabilities.length > 0) {
                    try {
                        const explanationResult = await generateCodeExplanations({
                            code: validatedCode,
                            analysis: JSON.stringify({ issues, securityVulnerabilities }, null, 2),
                        });
                        explanation = explanationResult.explanation;
                    } catch (e) {
                        explanation = "Could not generate an AI explanation. Please review the issues manually.";
                    }
                }
                
                setAnalysisResult({
                    score,
                    issues,
                    explanation,
                    securityVulnerabilities,
                    complexity: complexityResult,
                    walkthrough: walkthroughResult.walkthrough,
                });
            } catch (err: any) {
                setError(err.message || "An unexpected error occurred during analysis.");
            } finally {
                setIsAnalyzing(false);
            }
        };

        performAnalysis(validation.data);
    }, [code, user, isUserLoading]);

    const handleRetry = () => {
        window.location.reload();
    };

    if (!code) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-3xl">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Invalid Input</AlertTitle>
                        <AlertDescription>No code was provided for analysis.</AlertDescription>
                    </Alert>
                </div>
            </main>
        );
    }

    if (userError) {
        return (
            <main className="flex-1 p-4 md:p-8">
                 <div className="mx-auto max-w-3xl">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Authentication Error</AlertTitle>
                        <AlertDescription>
                            <p className="font-semibold">Firebase Authentication could not be initialized:</p>
                            <code className="text-xs block mt-2 bg-background/50 p-2 rounded">{userError.message}</code>
                            <p className="mt-4">Please ensure that Anonymous Authentication is enabled in the Firebase Console.</p>
                        </AlertDescription>
                    </Alert>
                </div>
            </main>
        );
    }

    if (isUserLoading || !user) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-7xl flex flex-col items-center justify-center gap-4 text-center min-h-[400px]">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <h2 className="text-xl font-semibold">Authenticating with CodeGuardian...</h2>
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
        const isApiDisabled = error === "API_NOT_ENABLED";
        return (
            <main className="flex-1 p-4 md:p-8">
                 <div className="mx-auto max-w-3xl">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>{isApiDisabled ? "Vertex AI API Required" : "Analysis Failed"}</AlertTitle>
                        <AlertDescription className="space-y-4">
                            <p className="font-semibold">
                                {isApiDisabled 
                                    ? "The 'Vertex AI for Firebase' API is not enabled in your project."
                                    : "An error occurred during the analysis process."}
                            </p>
                            
                            {isApiDisabled ? (
                                <div className="pt-2">
                                    <Button asChild variant="outline" className="bg-white/10 hover:bg-white/20 border-white/20">
                                        <a 
                                            href="https://console.firebase.google.com/project/codeguardian-93347/ailogic/" 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2"
                                        >
                                            Enable API in Firebase Console <ExternalLink className="h-4 w-4" />
                                        </a>
                                    </Button>
                                    <div className="mt-6 flex flex-col gap-2">
                                        <p className="text-xs opacity-70 italic">If you have already enabled the API, it may take 3-5 minutes for the changes to propagate.</p>
                                        <Button onClick={handleRetry} variant="secondary" size="sm" className="w-fit">
                                            <RefreshCw className="mr-2 h-3 w-3" /> Retry Analysis
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <code className="text-xs block mt-2 bg-background/50 p-2 rounded">{error}</code>
                                    <Button onClick={handleRetry} variant="outline" size="sm">
                                        <RefreshCw className="mr-2 h-3 w-3" /> Try Again
                                    </Button>
                                </>
                            )}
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
                    <p className="max-w-md mt-2 text-muted-foreground">Running static analysis, security scans, and algorithmic evaluation using Firebase AI.</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-2xl mt-8">
                    {['Security', 'Performance', 'Cleanliness', 'Documentation'].map((task) => (
                        <div key={task} className="flex flex-col items-center gap-2 p-4 bg-background/50 rounded-lg border border-border/50">
                            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                                <div className="h-full bg-primary animate-[loading_2s_ease-in-out_infinite]" style={{ width: '40%' }}></div>
                            </div>
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">{task}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
