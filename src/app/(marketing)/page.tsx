"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { ArrowRight, ShieldAlert, Zap, Box, TerminalSquare } from 'lucide-react';
import { MouseEvent } from 'react';

function MotionTiltCard({ children }: { children: React.ReactNode }) {
  const x = useMotionValue(200);
  const y = useMotionValue(200);

  const rotateX = useTransform(y, [0, 400], [10, -10]);
  const rotateY = useTransform(x, [0, 400], [-10, 10]);

  function handleMouse(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  }

  function handleMouseLeave() {
    x.set(200);
    y.set(200);
  }

  return (
    <motion.div
      style={{
        perspective: 1000,
        transformStyle: "preserve-3d"
      }}
      onMouseMove={handleMouse}
      onMouseLeave={handleMouseLeave}
      className="h-full w-full"
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function LandingPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative w-full py-24 lg:py-32 xl:py-48 flex items-center justify-center text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/5 z-0" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(var(--primary-rgb),0.1),_transparent_40%)] z-0" />
        
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="flex flex-col items-center space-y-8"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs tracking-widest font-bold uppercase text-primary shadow-sm shadow-primary/10">
              <span className="flex h-2 w-2 rounded-full bg-primary mr-3 animate-pulse" />
              Core Systems Online — v2.0
            </motion.div>
            
            <motion.h1 variants={itemVariants} className="text-5xl font-bold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl/none max-w-4xl font-headline">
              Enterprise-Grade <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Algorithmic Integrity</span>
            </motion.h1>
            
            <motion.p variants={itemVariants} className="mx-auto max-w-[800px] text-muted-foreground md:text-xl lg:text-2xl leading-relaxed">
              Secure your infrastructure with real-time algorithmic complexity analysis, automated technical debt scoring, and comprehensive vulnerability auditing.
            </motion.p>
            
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 mt-8">
              <Button asChild size="lg" className="h-14 px-8 text-lg rounded-none bg-primary/90 hover:bg-primary shadow-lg shadow-primary/20 transition-all border border-primary">
                <Link href="/dashboard">
                  <TerminalSquare className="mr-3 h-5 w-5" />
                  Initialize Executive Workspace
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-14 px-8 text-lg rounded-none backdrop-blur-md bg-background/50 hover:bg-background/80 transition-all border-border/50">
                <a href="#architecture">Review Architecture Documentation</a>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="architecture" className="w-full py-24 bg-muted/30 border-t border-border/50">
        <div className="container px-4 md:px-6">
          <div className="grid gap-12 lg:grid-cols-3">
            <MotionTiltCard>
              <div className="flex flex-col space-y-4 p-8 h-full bg-card/50 backdrop-blur-sm border border-border/50 hover:bg-card/80 transition-colors shadow-2xl">
                <div className="flex h-16 w-16 items-center justify-center bg-primary/10 border border-primary/20">
                  <Zap className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-2xl font-bold font-headline tracking-tight">Static Analysis Engine</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  Compute deterministic Big-O Time and Space Complexity. Establish rigorous technical debt metrics to prevent architectural decay at scale.
                </p>
              </div>
            </MotionTiltCard>
            
            <MotionTiltCard>
              <div className="flex flex-col space-y-4 p-8 h-full bg-card/50 backdrop-blur-sm border border-border/50 hover:bg-card/80 transition-colors shadow-2xl">
                <div className="flex h-16 w-16 items-center justify-center bg-destructive/10 border border-destructive/20">
                  <ShieldAlert className="h-8 w-8 text-destructive" />
                </div>
                <h3 className="text-2xl font-bold font-headline tracking-tight">Vulnerability Auditing</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  Execute high-fidelity scans against the OWASP Top 10 matrix. Identify hardcoded credentials, SQL injection pathways, and compliance violations instantly.
                </p>
              </div>
            </MotionTiltCard>

            <MotionTiltCard>
              <div className="flex flex-col space-y-4 p-8 h-full bg-card/50 backdrop-blur-sm border border-border/50 hover:bg-card/80 transition-colors shadow-2xl">
                <div className="flex h-16 w-16 items-center justify-center bg-accent/10 border border-accent/20">
                  <Box className="h-8 w-8 text-accent" />
                </div>
                <h3 className="text-2xl font-bold font-headline tracking-tight">Operational Toolchain</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  Deploy a suite of 20+ specialized DevOps and Architectural tools. Automatically compile Docker configurations, CI/CD YAML, and structural visualizations.
                </p>
              </div>
            </MotionTiltCard>
          </div>
        </div>
      </section>
    </div>
  );
}
