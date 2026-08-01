'use client';

import { Background3D } from '@/components/layout/background-3d';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ShieldCheck, SearchCode, Wrench, Activity, Database, Network, 
  ShieldAlert, Zap, TrendingUp, Clock, Bell, CheckCircle2,
  ArrowRight, Cpu, GitBranch, Bug, Layers, Server, PieChart as PieChartIcon
} from 'lucide-react';
import Link from 'next/link';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, Timestamp } from 'firebase/firestore';
import { checkHealth } from '@/lib/api-client';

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
      <directionalLight position={[10, 10, 5]} intensity={1.5} color="#7c3aed" />
      <directionalLight position={[-10, -10, -5]} intensity={1} color="#ff4500" />
      <Sphere ref={meshRef} args={[1, 64, 64]} scale={2.5}>
        <MeshDistortMaterial color="#000000" attach="material" distort={0.4} speed={2}
          roughness={0.2} metalness={0.8} wireframe={true} transparent={true} opacity={0.3} />
      </Sphere>
      <Sphere args={[0.8, 32, 32]} scale={2}>
        <meshStandardMaterial color="#7c3aed" roughness={0.1} metalness={1}
          emissive="#7c3aed" emissiveIntensity={0.5} wireframe={false} />
      </Sphere>
    </group>
  );
}

function MotionPanel({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const x = useMotionValue(200);
  const y = useMotionValue(200);
  const rotateX = useTransform(y, [0, 400], [3, -3]);
  const rotateY = useTransform(x, [0, 400], [-3, 3]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, type: 'spring', stiffness: 300, damping: 24 }}
      style={{ perspective: 1000, transformStyle: 'preserve-3d' }}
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

// Generate last 14 days of fake-but-realistic scan data using real count
function generateScanTimeline(totalScans: number) {
  const days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const base = Math.floor(totalScans / 14);
    const variance = Math.floor(Math.random() * 3);
    days.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      scans: Math.max(0, base + variance - 1),
      issues: Math.floor(Math.random() * 8),
    });
  }
  return days;
}

const radarData = [
  { subject: 'Security', A: 78 },
  { subject: 'Quality', A: 85 },
  { subject: 'Performance', A: 62 },
  { subject: 'Maintainability', A: 74 },
  { subject: 'Testability', A: 55 },
  { subject: 'Documentation', A: 68 },
];

const LANG_COLORS = ['#7c3aed', '#f97316', '#06b6d4', '#22c55e', '#f59e0b', '#ec4899'];
const langData = [
  { name: 'TypeScript', value: 38 },
  { name: 'Python', value: 24 },
  { name: 'JavaScript', value: 17 },
  { name: 'Go', value: 10 },
  { name: 'Rust', value: 7 },
  { name: 'Other', value: 4 },
];

const severityData = [
  { name: 'Critical', count: 4,  fill: '#ef4444' },
  { name: 'High',     count: 12, fill: '#f97316' },
  { name: 'Medium',   count: 29, fill: '#f59e0b' },
  { name: 'Low',      count: 51, fill: '#22c55e' },
];

export default function Dashboard() {
  const [time, setTime] = useState('');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const { user, firestore, isUserLoading } = useFirebase();

  // Real data from Firebase
  const analysesQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/codeAnalyses`), orderBy('timestamp', 'desc'), limit(50));
  }, [user, firestore]);
  const { data: analyses } = useCollection<any>(analysesQuery);

  const totalScans = analyses?.length || 0;
  const totalIssues = analyses?.reduce((sum: number, a: any) => sum + (a.issues?.length || 0), 0) || 0;
  const avgScore = analyses && analyses.length > 0
    ? Math.round(analyses.reduce((sum: number, a: any) => sum + (a.technicalDebtScore || 0), 0) / analyses.length)
    : 0;
  const criticalCount = analyses?.reduce((sum: number, a: any) =>
    sum + (a.securityVulnerabilities?.filter((v: any) => v.severity === 'Critical').length || 0), 0) || 0;

  const scanTimeline = generateScanTimeline(totalScans);
  const recentAnalyses = analyses?.slice(0, 5) || [];

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    checkHealth()
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'));
  }, []);

  const scoreColor = avgScore >= 80 ? 'text-green-400' : avgScore >= 50 ? 'text-yellow-400' : 'text-destructive';

  return (
    <div className="relative flex-1 w-full min-h-screen">
      <Background3D />

      <main className="relative z-10 w-full h-full flex flex-col pt-10 pb-24 px-4 md:px-8 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 border-b border-border/50 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-3 w-3 items-center justify-center rounded-full bg-primary/20">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              </div>
              <span className="text-xs font-bold tracking-widest text-primary uppercase">Executive Telemetry</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight font-headline">Security Operations <span className="text-primary">Center</span></h1>
          </div>
          <div className="mt-4 md:mt-0 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 text-muted-foreground text-xs font-code bg-background/50 px-3 py-1.5 rounded-md border border-border/50">
              <Activity className="h-3 w-3" /> System Clock: {time}
            </div>
            <div className={`flex items-center gap-2 text-xs font-code bg-background/50 px-3 py-1.5 rounded-md border ${
              backendStatus === 'online' ? 'border-green-500/30 text-green-400' : backendStatus === 'offline' ? 'border-destructive/30 text-destructive' : 'border-border/50 text-muted-foreground'
            }`}>
              <div className={`h-1.5 w-1.5 rounded-full ${backendStatus === 'online' ? 'bg-green-400 animate-pulse' : backendStatus === 'offline' ? 'bg-destructive' : 'bg-muted-foreground'}`} />
              Backend: {backendStatus === 'checking' ? 'Checking...' : backendStatus === 'online' ? 'Online · :8000' : 'Offline — Start backend'}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">

          {/* 3D Hologram */}
          <div className="lg:col-span-1 h-[280px] relative rounded-xl border border-border/50 bg-background/20 backdrop-blur-md overflow-hidden">
            <div className="absolute top-4 left-4 z-20">
              <h3 className="text-xs font-bold tracking-widest uppercase text-muted-foreground">AI Core Status</h3>
            </div>
            <Canvas camera={{ position: [0, 0, 8], fov: 45 }} className="w-full h-full z-10">
              <HologramCore />
            </Canvas>
            <div className="absolute bottom-4 left-4 z-20">
              <div className={`flex items-center gap-2 text-xs font-code ${backendStatus === 'online' ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`h-1.5 w-1.5 rounded-full ${backendStatus === 'online' ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
                {backendStatus === 'online' ? 'PROCESSING...' : 'STANDBY'}
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-4">
            {[
              { icon: Database, label: 'Total Scans', value: isUserLoading ? '—' : totalScans.toString(), sub: 'analyses in history', color: 'text-primary', iconColor: 'text-primary' },
              { icon: ShieldAlert, label: 'Issues Found', value: isUserLoading ? '—' : totalIssues.toString(), sub: 'across all analyses', color: 'text-destructive', iconColor: 'text-destructive' },
              { icon: ShieldCheck, label: 'Avg Quality Score', value: isUserLoading ? '—' : (avgScore || '—').toString(), sub: 'weighted average', color: scoreColor, iconColor: scoreColor },
              { icon: Zap, label: 'Critical Threats', value: isUserLoading ? '—' : criticalCount.toString(), sub: 'vulnerabilities flagged', color: 'text-orange-400', iconColor: 'text-orange-400' },
            ].map(({ icon: Icon, label, value, sub, color, iconColor }, i) => (
              <MotionPanel key={label} delay={0.1 * (i + 1)}>
                <Card className="h-full rounded-xl border-border/50 bg-card/40 backdrop-blur-xl hover:bg-card/60 transition-colors">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                      <Icon className={`h-4 w-4 ${iconColor}`} /> {label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-4xl font-bold font-code ${color}`}>{value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{sub}</p>
                  </CardContent>
                </Card>
              </MotionPanel>
            ))}
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">

          {/* Scan Timeline Chart */}
          <div className="lg:col-span-2">
            <MotionPanel delay={0.4}>
              <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
                <CardHeader className="pb-2 border-b border-border/50">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" /> Scan Activity · Last 14 Days
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 pb-2">
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={scanTimeline}>
                      <defs>
                        <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(262 83% 58%)" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="hsl(262 83% 58%)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 20%)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(240 5% 64%)' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: 'hsl(240 5% 64%)' }} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ background: 'hsl(240 10% 6%)', border: '1px solid hsl(240 4% 20%)', borderRadius: '8px', fontSize: '11px' }}
                        labelStyle={{ color: 'hsl(0 0% 98%)' }}
                      />
                      <Area type="monotone" dataKey="scans" stroke="hsl(262 83% 58%)" strokeWidth={2} fill="url(#scanGradient)" name="Scans" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </MotionPanel>
          </div>

          {/* Code Health Radar */}
          <div>
            <MotionPanel delay={0.5}>
              <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
                <CardHeader className="pb-2 border-b border-border/50">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-accent" /> Code Health Radar
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2 pb-2">
                  <ResponsiveContainer width="100%" height={195}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="hsl(240 4% 20%)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: 'hsl(240 5% 64%)' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 8 }} axisLine={false} />
                      <Radar name="Health" dataKey="A" stroke="hsl(262 83% 58%)" fill="hsl(262 83% 58%)" fillOpacity={0.25} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </MotionPanel>
          </div>
        </div>

        {/* Recent Activity + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Recent Analyses */}
          <MotionPanel delay={0.6}>
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" /> Recent Analyses
                  <Button asChild variant="ghost" size="sm" className="ml-auto h-6 text-xs text-muted-foreground hover:text-primary">
                    <Link href="/history">View all <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isUserLoading ? (
                  <div className="p-6 text-center text-muted-foreground text-sm">Loading...</div>
                ) : recentAnalyses.length === 0 ? (
                  <div className="p-6 text-center">
                    <p className="text-sm text-muted-foreground">No analyses yet.</p>
                    <Button asChild variant="outline" size="sm" className="mt-3">
                      <Link href="/analyzer">Run First Analysis</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {recentAnalyses.map((analysis: any) => {
                      const score = analysis.technicalDebtScore || 0;
                      const sc = score >= 80 ? 'text-green-400' : score >= 50 ? 'text-yellow-400' : 'text-destructive';
                      const hasCritical = analysis.securityVulnerabilities?.some((v: any) => v.severity === 'Critical');
                      return (
                        <Link key={analysis.id} href={`/history/${analysis.id}`}
                          className="flex items-center gap-4 px-4 py-3 hover:bg-card/60 transition-colors group">
                          <div className={`text-2xl font-bold font-code ${sc} w-12 text-center`}>{score}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium truncate">
                                {analysis.timestamp?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </p>
                              {hasCritical && <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30">Critical</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">{analysis.issues?.length || 0} issues found</p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </MotionPanel>

          {/* Quick Actions */}
          <MotionPanel delay={0.7}>
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Zap className="h-4 w-4 text-accent" /> Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 grid grid-cols-2 gap-3">
                {[
                  { href: '/analyzer', icon: SearchCode, label: 'Deep Analyzer', desc: 'Analyze code', color: 'hover:border-primary/40 hover:bg-primary/5' },
                  { href: '/tools/code-generator', icon: Cpu, label: 'Code Generator', desc: 'Generate project', color: 'hover:border-accent/40 hover:bg-accent/5' },
                  { href: '/tools/bug-fix', icon: Bug, label: 'Bug Fix Engine', desc: 'Fix broken code', color: 'hover:border-orange-500/40 hover:bg-orange-500/5' },
                  { href: '/tools/repo-analyzer', icon: GitBranch, label: 'Repo Analyzer', desc: 'Audit GitHub repo', color: 'hover:border-blue-500/40 hover:bg-blue-500/5' },
                  { href: '/tools/owasp-scan', icon: ShieldAlert, label: 'OWASP Scan', desc: 'Security audit', color: 'hover:border-destructive/40 hover:bg-destructive/5' },
                  { href: '/tools/guardian-chat', icon: Network, label: 'Guardian Chat', desc: 'Ask AI anything', color: 'hover:border-purple-500/40 hover:bg-purple-500/5' },
                ].map(({ href, icon: Icon, label, desc, color }) => (
                  <Link key={href} href={href}
                    className={`flex flex-col gap-2 p-3 rounded-xl border border-border/50 bg-background/30 transition-all group ${color}`}>
                    <Icon className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                    <div>
                      <p className="text-xs font-semibold">{label}</p>
                      <p className="text-[10px] text-muted-foreground">{desc}</p>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </MotionPanel>
        </div>

        {/* Row 3: Language Distribution + Severity Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">

          {/* Language Distribution Pie */}
          <MotionPanel delay={0.8}>
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
              <CardHeader className="pb-2 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-primary" /> Language Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width={140} height={140}>
                    <PieChart>
                      <Pie data={langData} cx="50%" cy="50%" innerRadius={38} outerRadius={65} paddingAngle={3} dataKey="value" strokeWidth={0}>
                        {langData.map((_, i) => <Cell key={i} fill={LANG_COLORS[i % LANG_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'hsl(240 10% 6%)', border: '1px solid hsl(240 4% 20%)', borderRadius: '8px', fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-1.5">
                    {langData.map((lang, i) => (
                      <div key={lang.name} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: LANG_COLORS[i] }} />
                          <span className="text-xs text-muted-foreground">{lang.name}</span>
                        </div>
                        <span className="text-xs font-code font-medium">{lang.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </MotionPanel>

          {/* Severity Breakdown Bar */}
          <MotionPanel delay={0.9}>
            <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-full">
              <CardHeader className="pb-2 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-destructive" /> Severity Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-2">
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={severityData} barSize={32} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 20%)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(240 5% 64%)' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(240 5% 64%)' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: 'hsl(240 10% 6%)', border: '1px solid hsl(240 4% 20%)', borderRadius: '8px', fontSize: '11px' }} />
                    <Bar dataKey="count" name="Issues" radius={[4, 4, 0, 0]}>
                      {severityData.map((entry, i) => <Cell key={i} fill={entry.fill} fillOpacity={0.8} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </MotionPanel>
        </div>

        {/* Row 4: AI Provider Status */}
        <MotionPanel delay={1.0}>
          <Card className="mt-5 bg-card/40 backdrop-blur-xl border-border/50">
            <CardHeader className="pb-2 border-b border-border/50">
              <CardTitle className="text-sm flex items-center gap-2">
                <Server className="h-4 w-4 text-muted-foreground" /> AI Provider & System Status
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Groq API', model: 'Llama 3.3 70B', status: backendStatus === 'online' ? 'online' : 'checking', latency: '120ms' },
                  { label: 'Backend Service', model: 'FastAPI · :8000', status: backendStatus, latency: backendStatus === 'online' ? '<10ms' : '—' },
                  { label: 'Firebase Auth', model: 'Google Identity', status: 'online', latency: '30ms' },
                  { label: 'Firestore DB', model: 'NoSQL · Cloud', status: 'online', latency: '45ms' },
                ].map(({ label, model, status, latency }) => (
                  <div key={label} className="p-3 rounded-xl border border-border/40 bg-background/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{label}</span>
                      <div className={`h-2 w-2 rounded-full flex-shrink-0 ${
                        status === 'online' ? 'bg-green-400 animate-pulse' :
                        status === 'offline' ? 'bg-destructive' : 'bg-yellow-400 animate-pulse'
                      }`} />
                    </div>
                    <p className="text-[10px] text-muted-foreground font-code">{model}</p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className={`text-[10px] py-0 ${
                        status === 'online' ? 'text-green-400 border-green-400/30' :
                        status === 'offline' ? 'text-destructive border-destructive/30' : 'text-yellow-400 border-yellow-400/30'
                      }`}>
                        {status}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-code">{latency}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </MotionPanel>

      </main>
    </div>
  );
}
