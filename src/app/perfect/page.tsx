
'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { codeSchema, type GeneratePerfectCodeOutput } from '@/lib/types';
import PerfectView from './perfect-view';
import { Loader2, AlertTriangle, Home } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { generatePerfectCode } from '@/ai/flows/generate-perfect-code';
import { useUser } from '@/firebase';

export default function PerfectCodePage() {
    return (
        <Suspense fallback={
            <main className="flex-1 p-4 md:p-8">
                <LoadingState />
            </main>
        }>
            <PerfectCodeContent />
        </Suspense>
    );
}

function PerfectCodeContent() {
    const searchParams = useSearchParams();
    const code = searchParams.get('code') || '';
    const mode = searchParams.get('mode') || 'improve';
    const preserveStyle = searchParams.get('preserveStyle') === 'true';
    const { user, isUserLoading } = useUser();

    const [excludedFixes, setExcludedFixes] = useState<string[]>([]);
    const [perfectResult, setPerfectResult] = useState<GeneratePerfectCodeOutput | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!code || isUserLoading || !user) return;

        const validation = codeSchema.safeParse(code);
        if (!validation.success) {
            setError("The provided code was not valid. Please go back and try again.");
            return;
        }

        const performPerfection = async (validatedCode: string) => {
            setIsGenerating(true);
            setError(null);
            try {
                const result = await generatePerfectCode({ 
                    code: validatedCode,
                    optimization_mode: mode,
                    preserve_style: preserveStyle,
                    excluded_fixes: excludedFixes
                });
                setPerfectResult(result);
            } catch (err: any) {
                console.error("Perfection process failed:", err);
                setError(err.message || "An unexpected error occurred while generating the perfect code.");
            } finally {
                setIsGenerating(false);
            }
        };

        performPerfection(validation.data);
    }, [code, mode, preserveStyle, excludedFixes, user, isUserLoading]);

    if (!code) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <div className="mx-auto max-w-4xl text-center">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Invalid Input</AlertTitle>
                        <AlertDescription>No code was provided for processing.</AlertDescription>
                    </Alert>
                    <Button asChild variant="outline" className="mt-4">
                        <Link href="/analyzer"><Home className="mr-2" /> Go Back to Analyzer</Link>
                    </Button>
                </div>
            </main>
        );
    }

    if (isUserLoading || isGenerating) {
        return (
            <main className="flex-1 p-4 md:p-8">
                <LoadingState />
            </main>
        );
    }

    if (error) {
        return (
             <div className="mx-auto max-w-4xl p-8">
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Generation Failed</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <div className="mt-4 flex justify-center">
                    <Button asChild variant="outline">
                        <Link href="/analyzer">Back to Analyzer</Link>
                    </Button>
                </div>
            </div>
        )
    }

    if (!perfectResult) return null;

    return (
        <main className="flex-1 p-4 md:p-8">
            <PerfectView 
                originalCode={code} 
                perfectCodeResult={perfectResult} 
                onRegenerate={(newExcludedFixes) => setExcludedFixes(newExcludedFixes)} 
            />
        </main>
    );
}

function LoadingState() {
    return (
        <div className="mx-auto max-w-4xl">
            <Card className="flex flex-col items-center justify-center gap-4 p-8 text-center min-h-[400px] bg-card/70 backdrop-blur-xl border-border/50 shadow-lg shadow-primary/5">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <h2 className="text-xl font-semibold">Crafting Perfection...</h2>
                <p className="max-w-md text-muted-foreground">
                    The AI Guardian is using the Firebase AI service to rewrite your code to be flawless.
                </p>
            </Card>
        </div>
    )
}
