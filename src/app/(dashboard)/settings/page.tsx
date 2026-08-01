"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Settings, Palette, BrainCircuit, Code2, Bell, Keyboard,
  FlaskConical, Lock, User, Key, Zap, Monitor, Sun, Moon,
  CheckCircle2, Eye, EyeOff
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const SECTIONS = [
  { id: "appearance",   label: "Appearance",          icon: Palette },
  { id: "ai",          label: "AI Providers",         icon: BrainCircuit },
  { id: "editor",      label: "Editor",               icon: Code2 },
  { id: "notifications",label: "Notifications",       icon: Bell },
  { id: "shortcuts",   label: "Keyboard Shortcuts",   icon: Keyboard },
  { id: "experimental",label: "Experimental",         icon: FlaskConical },
  { id: "security",    label: "Security",             icon: Lock },
  { id: "account",     label: "Account",              icon: User },
  { id: "apikeys",     label: "API Keys",             icon: Key },
];

const SHORTCUTS = [
  { keys: ["⌘", "K"],   action: "Open Command Palette" },
  { keys: ["⌘", "⇧", "A"], action: "Open Analyzer" },
  { keys: ["⌘", "⇧", "T"], action: "Open Armory" },
  { keys: ["⌘", "↵"],   action: "Run Analysis / Submit" },
  { keys: ["Esc"],      action: "Close modal / palette" },
  { keys: ["⌘", "C"],   action: "Copy result" },
  { keys: ["⌘", "D"],   action: "Download result" },
];

export default function SettingsPage() {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState("appearance");

  // Appearance
  const [accentColor, setAccentColor] = useState("#7c3aed");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [compactMode, setCompactMode] = useState(false);

  // AI
  const [primaryModel, setPrimaryModel] = useState("llama-3.3-70b-versatile");
  const [analysisModel, setAnalysisModel] = useState("llama-3.1-8b-instant");

  // Editor
  const [fontSize, setFontSize] = useState("14");
  const [fontFamily, setFontFamily] = useState("JetBrains Mono");
  const [fontLigatures, setFontLigatures] = useState(true);
  const [minimap, setMinimap] = useState(true);
  const [wordWrap, setWordWrap] = useState(false);
  const [lineNumbers, setLineNumbers] = useState(true);

  // Notifications
  const [notifyAnalysis, setNotifyAnalysis] = useState(true);
  const [notifyReport, setNotifyReport] = useState(true);
  const [notifyErrors, setNotifyErrors] = useState(true);

  // Experimental
  const [devMode, setDevMode] = useState(false);
  const [enterpriseAnalyzer, setEnterpriseAnalyzer] = useState(false);
  const [betaTools, setBetaTools] = useState(false);

  // API Keys
  const [groqKey, setGroqKey] = useState("");
  const [showGroq, setShowGroq] = useState(false);

  const handleSave = () => {
    toast({ title: "Settings saved", description: "Your preferences have been applied." });
  };

  const SectionPanel = ({ id, children }: { id: string; children: React.ReactNode }) =>
    activeSection === id ? <>{children}</> : null;

  const SettingRow = ({
    label, description, children
  }: { label: string; description?: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between gap-6 py-4 border-b border-border/40 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );

  return (
    <main className="p-4 md:p-8 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
            <Settings className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-headline">Settings</h1>
            <p className="text-sm text-muted-foreground">Configure your CodeGuardian workspace</p>
          </div>
        </div>

        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-52 shrink-0">
            <nav className="space-y-0.5 sticky top-8">
              {SECTIONS.map(s => {
                const Icon = s.icon;
                const isActive = activeSection === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setActiveSection(s.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    {s.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-4">

            {/* Appearance */}
            <SectionPanel id="appearance">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Appearance</CardTitle><CardDescription>Customize how CodeGuardian looks</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Accent Color" description="Primary brand color across the UI">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full border border-border" style={{ background: accentColor }} />
                      <input type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)}
                        className="h-8 w-20 cursor-pointer rounded border border-border/50 bg-transparent text-sm" />
                    </div>
                  </SettingRow>
                  <SettingRow label="Reduce Motion" description="Minimize animations for accessibility">
                    <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} />
                  </SettingRow>
                  <SettingRow label="Compact Mode" description="Use denser spacing throughout the UI">
                    <Switch checked={compactMode} onCheckedChange={setCompactMode} />
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* AI Providers */}
            <SectionPanel id="ai">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>AI Providers</CardTitle><CardDescription>Configure AI model selection</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Primary Model" description="Used for code generation and refactoring">
                    <Select value={primaryModel} onValueChange={setPrimaryModel}>
                      <SelectTrigger className="w-52 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile</SelectItem>
                        <SelectItem value="llama-3.1-70b-versatile">Llama 3.1 70B</SelectItem>
                        <SelectItem value="mixtral-8x7b-32768">Mixtral 8x7B</SelectItem>
                        <SelectItem value="gemma2-9b-it">Gemma2 9B</SelectItem>
                      </SelectContent>
                    </Select>
                  </SettingRow>
                  <SettingRow label="Analysis Model" description="Used for fast quality and security scans">
                    <Select value={analysisModel} onValueChange={setAnalysisModel}>
                      <SelectTrigger className="w-52 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="llama-3.1-8b-instant">Llama 3.1 8B Instant</SelectItem>
                        <SelectItem value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile</SelectItem>
                        <SelectItem value="gemma2-9b-it">Gemma2 9B</SelectItem>
                      </SelectContent>
                    </Select>
                  </SettingRow>
                  <SettingRow label="Provider Status" description="Current AI provider availability">
                    <Badge variant="outline" className="gap-1.5 text-green-400 border-green-400/30 bg-green-400/5">
                      <div className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" /> Groq · Online
                    </Badge>
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Editor */}
            <SectionPanel id="editor">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Editor Preferences</CardTitle><CardDescription>Configure the Monaco code editor</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Font Size" description="Editor font size in pixels">
                    <Select value={fontSize} onValueChange={setFontSize}>
                      <SelectTrigger className="w-28 bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["12","13","14","15","16","18","20"].map(s => <SelectItem key={s} value={s}>{s}px</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </SettingRow>
                  <SettingRow label="Font Family" description="Monospace font for the editor">
                    <Select value={fontFamily} onValueChange={setFontFamily}>
                      <SelectTrigger className="w-48 bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="JetBrains Mono">JetBrains Mono</SelectItem>
                        <SelectItem value="Fira Code">Fira Code</SelectItem>
                        <SelectItem value="Source Code Pro">Source Code Pro</SelectItem>
                        <SelectItem value="monospace">System Monospace</SelectItem>
                      </SelectContent>
                    </Select>
                  </SettingRow>
                  <SettingRow label="Font Ligatures" description="Enable programming ligatures (→, ≤, ===)">
                    <Switch checked={fontLigatures} onCheckedChange={setFontLigatures} />
                  </SettingRow>
                  <SettingRow label="Show Minimap" description="Display code minimap in the editor">
                    <Switch checked={minimap} onCheckedChange={setMinimap} />
                  </SettingRow>
                  <SettingRow label="Word Wrap" description="Wrap long lines in the editor">
                    <Switch checked={wordWrap} onCheckedChange={setWordWrap} />
                  </SettingRow>
                  <SettingRow label="Line Numbers" description="Show line numbers in the editor">
                    <Switch checked={lineNumbers} onCheckedChange={setLineNumbers} />
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Notifications */}
            <SectionPanel id="notifications">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>Control in-app notification preferences</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Analysis Completed" description="Notify when a code analysis finishes">
                    <Switch checked={notifyAnalysis} onCheckedChange={setNotifyAnalysis} />
                  </SettingRow>
                  <SettingRow label="Report Generated" description="Notify when a report is ready to download">
                    <Switch checked={notifyReport} onCheckedChange={setNotifyReport} />
                  </SettingRow>
                  <SettingRow label="Errors & Failures" description="Notify when an analysis or generation fails">
                    <Switch checked={notifyErrors} onCheckedChange={setNotifyErrors} />
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Keyboard Shortcuts */}
            <SectionPanel id="shortcuts">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Keyboard Shortcuts</CardTitle><CardDescription>Reference for all available keyboard shortcuts</CardDescription></CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {SHORTCUTS.map(({ keys, action }) => (
                      <div key={action} className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0">
                        <span className="text-sm text-muted-foreground">{action}</span>
                        <div className="flex items-center gap-1">
                          {keys.map(k => (
                            <kbd key={k} className="px-2 py-0.5 text-xs bg-muted rounded border border-border/50 font-code text-foreground">
                              {k}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Experimental */}
            <SectionPanel id="experimental">
              <Card className="bg-card/40 border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">Experimental Features <Badge variant="outline" className="text-xs text-yellow-400 border-yellow-400/30">Beta</Badge></CardTitle>
                  <CardDescription>Unstable features — use at your own risk</CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Developer Mode" description="Expose raw API responses and debug information">
                    <Switch checked={devMode} onCheckedChange={setDevMode} />
                  </SettingRow>
                  <SettingRow label="Enterprise Analyzer" description="Enable multi-stage AI analysis pipeline (slower, more detailed)">
                    <Switch checked={enterpriseAnalyzer} onCheckedChange={setEnterpriseAnalyzer} />
                  </SettingRow>
                  <SettingRow label="Beta Tools" description="Access tools still in active development">
                    <Switch checked={betaTools} onCheckedChange={setBetaTools} />
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Security */}
            <SectionPanel id="security">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Security</CardTitle><CardDescription>Manage security preferences</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Session Management" description="You are signed in via Firebase Auth">
                    <Badge variant="outline" className="text-green-400 border-green-400/30 bg-green-400/5 gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Active Session
                    </Badge>
                  </SettingRow>
                  <SettingRow label="Audit Logs" description="All analysis and export actions are logged">
                    <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5">Enabled</Badge>
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Account */}
            <SectionPanel id="account">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>Account</CardTitle><CardDescription>Your CodeGuardian account information</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border/40">
                  <SettingRow label="Plan" description="Current subscription tier">
                    <Badge variant="outline" className="text-primary border-primary/30">Developer</Badge>
                  </SettingRow>
                  <SettingRow label="Sign Out" description="End your current session">
                    <Button variant="destructive" size="sm">Sign Out</Button>
                  </SettingRow>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* API Keys */}
            <SectionPanel id="apikeys">
              <Card className="bg-card/40 border-border/50">
                <CardHeader><CardTitle>API Keys</CardTitle><CardDescription>Manage backend AI provider credentials</CardDescription></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Groq API Key</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            type={showGroq ? "text" : "password"}
                            value={groqKey}
                            onChange={e => setGroqKey(e.target.value)}
                            placeholder="gsk_..."
                            className="bg-background/50 border-border/50 pr-10 font-code text-sm"
                          />
                          <button
                            onClick={() => setShowGroq(v => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showGroq ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <Button variant="outline" size="sm" className="border-border/50">Save</Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Get a free key at <a href="https://console.groq.com/keys" target="_blank" className="text-primary underline underline-offset-2">console.groq.com</a>. Stored only in your backend .env file.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </SectionPanel>

            {/* Save Button */}
            <div className="flex justify-end pt-2">
              <Button onClick={handleSave} className="gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
