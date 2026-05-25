"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Background3D } from "@/components/layout/background-3d";
import { TiltCard } from "@/components/tilt-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CloudRain, BrainCircuit, ShieldAlert, Cpu, 
  GitCommit, Network, SplitSquareHorizontal, Regex,
  FileJson, Database, FileTerminal, Accessibility,
  Globe, Braces, Sparkles, Box, FileCode2,
  Workflow, Microscope, ArrowRightLeft, Activity
} from "lucide-react";

const toolsList = [
  { id: "cost", name: "Cloud Cost Estimator", icon: CloudRain, category: "ops", description: "Estimate AWS/GCP execution costs based on time complexity." },
  { id: "memory", name: "Memory Leak Simulator", icon: Activity, category: "performance", description: "Predicts garbage collection pressure and memory bloat." },
  { id: "cicd", name: "CI/CD Pipeline Generator", icon: Workflow, category: "ops", description: "Generate GitHub Actions or GitLab CI YAML automatically." },
  { id: "docker", name: "Dockerfile Generator", icon: Box, category: "ops", description: "Create an optimized multi-stage Docker container config." },
  { id: "regex", name: "Regex Visualizer", icon: Regex, category: "code", description: "Extracts Regular Expressions and explains what they match." },
  { id: "minify", name: "Code Minifier", icon: SplitSquareHorizontal, category: "performance", description: "Simulate bundle size reduction and obfuscation." },
  { id: "lint", name: "Lint Config Generator", icon: FileJson, category: "code", description: "Creates ESLint / Prettier configs based on your codebase." },
  { id: "erd", name: "Database ERD Visualizer", icon: Database, category: "architecture", description: "Parses SQL/ORM models into an Entity-Relationship Diagram." },
  { id: "types", name: "Type Interface Extractor", icon: Braces, category: "code", description: "Automatically rips out TypeScript interfaces." },
  { id: "api", name: "API Endpoint Tester", icon: Network, category: "architecture", description: "Built-in client to ping generated backend routes." },
  { id: "a11y", name: "Accessibility Scanner", icon: Accessibility, category: "code", description: "Scans JSX/HTML for missing ARIA tags and contrast issues." },
  { id: "i18n", name: "i18n Extractor", icon: Globe, category: "code", description: "Finds hardcoded strings and converts to localization JSON." },
  { id: "flow", name: "Code Flow Diagram", icon: ArrowRightLeft, category: "architecture", description: "Uses Mermaid.js to generate visual flowchart diagrams." },
  { id: "hook", name: "Commit Threshold Simulator", icon: GitCommit, category: "ops", description: "Test Git Pre-commit hook blocking." },
  { id: "benchmark", name: "Performance Benchmark", icon: Cpu, category: "performance", description: "3D animated simulation of algorithmic execution." },
  { id: "owasp", name: "OWASP Vulnerability Scan", icon: ShieldAlert, category: "security", description: "Deep scan for known security vulnerabilities." },
  { id: "bigo", name: "Big-O Analyzer", icon: Microscope, category: "performance", description: "Mathematical complexity analysis of functions." },
  { id: "refactor", name: "Auto-Refactor Engine", icon: Sparkles, category: "code", description: "LLM-driven complete function rewrite." },
  { id: "test", name: "Unit Test Generator", icon: FileCode2, category: "code", description: "Generates comprehensive Jest/Vitest testing suites." },
  { id: "chat", name: "Guardian AI Chat", icon: BrainCircuit, category: "security", description: "Interactive chat with the analysis engine." }
];

export default function ToolsArmory() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const filteredTools = toolsList.filter(tool => {
    const matchesSearch = tool.name.toLowerCase().includes(search.toLowerCase()) || tool.description.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === "all" || tool.category === activeTab;
    return matchesSearch && matchesTab;
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 20 },
    show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="relative flex-1 w-full min-h-screen">
      <Background3D />
      
      <main className="relative z-10 w-full h-full pt-16 pb-32 px-4 md:px-8 max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 space-y-4"
        >
          <h1 className="text-4xl md:text-6xl font-bold font-headline tracking-tight">The <span className="text-primary">Armory</span></h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            Access 20+ specialized, working operational tools to deeply analyze, optimize, and secure your entire stack.
          </p>

          <div className="flex flex-col md:flex-row gap-4 pt-6">
            <Input 
              placeholder="Search tools..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md h-12 bg-background/50 backdrop-blur-xl border-border/50 text-lg"
            />
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="bg-background/50 backdrop-blur-xl border-border/50 h-12 p-1">
                <TabsTrigger value="all" className="h-full px-6">All</TabsTrigger>
                <TabsTrigger value="code" className="h-full px-6">Code & Logic</TabsTrigger>
                <TabsTrigger value="performance" className="h-full px-6">Performance</TabsTrigger>
                <TabsTrigger value="architecture" className="h-full px-6">Architecture</TabsTrigger>
                <TabsTrigger value="ops" className="h-full px-6">DevOps</TabsTrigger>
                <TabsTrigger value="security" className="h-full px-6">Security</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredTools.map((tool) => (
            <motion.div key={tool.id} variants={itemVariants}>
              <TiltCard className="h-full">
                <Card className="h-full bg-card/40 backdrop-blur-2xl border-white/10 shadow-xl hover:bg-card/60 transition-colors group cursor-pointer overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <CardHeader className="flex flex-row items-start justify-between pb-2">
                    <div className="p-3 bg-background/50 rounded-xl group-hover:bg-primary/20 transition-colors">
                      <tool.icon className="h-6 w-6 text-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground bg-background/50 px-2 py-1 rounded-md">
                      {tool.category}
                    </span>
                  </CardHeader>
                  <CardContent>
                    <CardTitle className="text-xl font-bold mb-2">{tool.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {tool.description}
                    </p>
                    <div className="mt-6 flex items-center text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0">
                      Launch Tool <ArrowRightLeft className="ml-2 h-4 w-4" />
                    </div>
                  </CardContent>
                </Card>
              </TiltCard>
            </motion.div>
          ))}
          
          {filteredTools.length === 0 && (
            <div className="col-span-full py-20 text-center text-muted-foreground text-lg">
              No tools found matching your search.
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
