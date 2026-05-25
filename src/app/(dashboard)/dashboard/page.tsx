'use client';

import { Background3D } from '@/components/layout/background-3d';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck, Zap, History, ShieldAlert, SearchCode, Wrench, Activity, Database, Network } from 'lucide-react';
import Link from 'next/link';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';

function HologramCore() {
  const meshRef = useRef<any>(null);

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * 0.2;
      meshRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} color="#00ffcc" />
      <directionalLight position={[-10, -10, -5]} intensity={1} color="#ff00ff" />
      <Sphere ref={meshRef} args={[1, 64, 64]} scale={2.5}>
        <MeshDistortMaterial
          color="#000000"
          attach="material"
          distort={0.4}
          speed={2}
          roughness={0.2}
          metalness={0.8}
          wireframe={true}
          transparent={true}
          opacity={0.3}
        />
      </Sphere>
      
      {/* Inner solid core */}
      <Sphere args={[0.8, 32, 32]} scale={2}>
        <meshStandardMaterial
          color="#00ffcc"
          roughness={0.1}
          metalness={1}
          emissive="#00ffcc"
          emissiveIntensity={0.5}
          wireframe={false}
        />
      </Sphere>
    </group>
  );
}

function MotionPanel({ children, delay = 0 }: { children: React.ReactNode, delay?: number }) {
  const x = useMotionValue(200);
  const y = useMotionValue(200);

  const rotateX = useTransform(y, [0, 400], [5, -5]);
  const rotateY = useTransform(x, [0, 400], [-5, 5]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, type: "spring", stiffness: 300, damping: 24 }}
      style={{ perspective: 1000, transformStyle: "preserve-3d" }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - rect.left);
        y.set(e.clientY - rect.top);
      }}
      onMouseLeave={() => { x.set(200); y.set(200); }}
      className="h-full w-full"
    >
      <motion.div style={{ rotateX, rotateY }} className="h-full w-full">
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function Dashboard() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative flex-1 w-full min-h-screen">
      <Background3D />
      
      <main className="relative z-10 w-full h-full flex flex-col pt-12 pb-32 px-4 md:px-8 max-w-7xl mx-auto">
        
        {/* Header Telemetry */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 border-b border-border/50 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-3 w-3 items-center justify-center rounded-full bg-primary/20">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              </div>
              <span className="text-xs font-bold tracking-widest text-primary uppercase">All Systems Nominal</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight font-headline">Executive Telemetry</h1>
          </div>
          
          <div className="mt-4 md:mt-0 flex flex-col items-end gap-1">
             <div className="flex items-center gap-2 text-muted-foreground text-xs font-code bg-background/50 px-3 py-1.5 rounded-md border border-border/50">
               <Activity className="h-3 w-3" /> System Clock: {time}
             </div>
             <div className="flex items-center gap-2 text-muted-foreground text-xs font-code bg-background/50 px-3 py-1.5 rounded-md border border-border/50">
               <Network className="h-3 w-3" /> Network Latency: 12ms
             </div>
          </div>
        </div>

        {/* Top Grid: Hologram & Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
           
           {/* Left: 3D Hologram Core */}
           <div className="lg:col-span-1 h-[300px] relative rounded-none border border-border/50 bg-background/20 backdrop-blur-md overflow-hidden">
             <div className="absolute top-4 left-4 z-20">
                <h3 className="text-xs font-bold tracking-widest uppercase text-muted-foreground">AI Core Status</h3>
             </div>
             <Canvas camera={{ position: [0, 0, 8], fov: 45 }} className="w-full h-full z-10">
                <HologramCore />
             </Canvas>
             <div className="absolute bottom-4 right-4 z-20 text-[10px] font-code text-primary animate-pulse">
                PROCESSING...
             </div>
           </div>

           {/* Right: Telemetry Metrics */}
           <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <MotionPanel delay={0.1}>
                 <Card className="h-full rounded-none border-border/50 bg-card/40 backdrop-blur-xl hover:bg-card/60 transition-colors">
                    <CardHeader className="pb-2">
                       <CardTitle className="text-sm text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                          <ShieldAlert className="h-4 w-4 text-destructive" /> Threats Mitigated
                       </CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="text-5xl font-bold font-code text-foreground">1,024</div>
                       <p className="text-xs text-muted-foreground mt-2">Zero-day vulnerabilities successfully isolated.</p>
                    </CardContent>
                 </Card>
              </MotionPanel>

              <MotionPanel delay={0.2}>
                 <Card className="h-full rounded-none border-border/50 bg-card/40 backdrop-blur-xl hover:bg-card/60 transition-colors">
                    <CardHeader className="pb-2">
                       <CardTitle className="text-sm text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                          <Database className="h-4 w-4 text-primary" /> Active Scans
                       </CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="text-5xl font-bold font-code text-foreground">89</div>
                       <p className="text-xs text-muted-foreground mt-2">Concurrent deep-analysis operations running.</p>
                    </CardContent>
                 </Card>
              </MotionPanel>
           </div>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <MotionPanel delay={0.3}>
              <Button asChild variant="outline" className="w-full h-auto p-0 rounded-none bg-background/20 backdrop-blur-xl border-border/50 hover:bg-primary/10 transition-all border group">
                 <Link href="/analyzer" className="flex flex-col items-start text-left p-8 space-y-4">
                    <div className="p-3 bg-primary/20 rounded-md border border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                       <SearchCode className="h-8 w-8" />
                    </div>
                    <div>
                       <h2 className="text-2xl font-bold font-headline mb-2 text-foreground group-hover:text-primary transition-colors">Initialize Static Analysis</h2>
                       <p className="text-sm text-muted-foreground whitespace-normal leading-relaxed">
                          Deploy the LLM engine to calculate deterministic Big-O complexity metrics and secure your source code architecture.
                       </p>
                    </div>
                 </Link>
              </Button>
           </MotionPanel>

           <MotionPanel delay={0.4}>
              <Button asChild variant="outline" className="w-full h-auto p-0 rounded-none bg-background/20 backdrop-blur-xl border-border/50 hover:bg-accent/10 transition-all border group">
                 <Link href="/tools" className="flex flex-col items-start text-left p-8 space-y-4">
                    <div className="p-3 bg-accent/20 rounded-md border border-accent/30 group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                       <Wrench className="h-8 w-8" />
                    </div>
                    <div>
                       <h2 className="text-2xl font-bold font-headline mb-2 text-foreground group-hover:text-accent transition-colors">Access Operational Toolchain</h2>
                       <p className="text-sm text-muted-foreground whitespace-normal leading-relaxed">
                          Open The Armory to access over 20 specialized DevOps workflows, CI/CD generators, and memory leak simulators.
                       </p>
                    </div>
                 </Link>
              </Button>
           </MotionPanel>
        </div>

      </main>
    </div>
  );
}
