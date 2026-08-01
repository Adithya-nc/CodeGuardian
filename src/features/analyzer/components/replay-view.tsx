'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle2, Circle, Loader2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

type ReplayStep = {
  id: string;
  label: string;
};

const steps: ReplayStep[] = [
  { id: 'upload', label: 'Uploading Project...' },
  { id: 'parse', label: 'Parsing Source Files...' },
  { id: 'ast', label: 'Building AST...' },
  { id: 'security', label: 'Running Security Engine...' },
  { id: 'complexity', label: 'Calculating Complexity...' },
  { id: 'smells', label: 'Detecting Code Smells...' },
  { id: 'fixes', label: 'Generating AI Fixes...' },
  { id: 'validate', label: 'Validating Changes...' },
  { id: 'report', label: 'Generating Report...' }
];

type ReplayViewProps = {
  onComplete: () => void;
};

export function ReplayView({ onComplete }: ReplayViewProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;

    if (currentStepIndex >= steps.length) {
      setTimeout(() => {
        onComplete();
      }, 800);
      return;
    }

    const timer = setTimeout(() => {
      setCurrentStepIndex(prev => prev + 1);
    }, 600); // 600ms per step

    return () => clearTimeout(timer);
  }, [currentStepIndex, isPlaying, onComplete]);

  const startReplay = () => {
    setCurrentStepIndex(0);
    setIsPlaying(true);
  };

  return (
    <Card className="w-full max-w-3xl mx-auto shadow-lg border-primary/20 bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Analysis Replay Mode
        </CardTitle>
        <CardDescription>
          Watch the Enterprise Engine analyze your codebase in real-time.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!isPlaying && currentStepIndex === -1 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Play className="h-16 w-16 text-muted-foreground mb-4 opacity-50" />
            <Button onClick={startReplay} size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Play className="mr-2 h-4 w-4" /> Start CI/CD Replay
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            {steps.map((step, index) => {
              const isPast = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;
              const isFuture = index > currentStepIndex;

              return (
                <div key={step.id} className={`flex items-center gap-4 transition-all duration-300 ${isFuture ? 'opacity-30' : 'opacity-100'}`}>
                  <div className="flex-shrink-0">
                    {isPast ? (
                      <CheckCircle2 className="h-6 w-6 text-green-500 transition-transform duration-300 scale-110" />
                    ) : isCurrent ? (
                      <Loader2 className="h-6 w-6 text-blue-500 animate-spin" />
                    ) : (
                      <Circle className="h-6 w-6 text-muted-foreground/30" />
                    )}
                  </div>
                  <div className={`font-medium ${isPast ? 'text-foreground' : isCurrent ? 'text-blue-500 font-bold' : 'text-muted-foreground'}`}>
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
