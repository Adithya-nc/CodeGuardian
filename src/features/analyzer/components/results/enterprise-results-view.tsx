'use client';

import React, { useState, useCallback } from 'react';
import { EnterpriseReport, EnterpriseIssue } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShieldAlert, Activity, FileCode, Search, Sparkles, Target, Zap, LayoutDashboard, Share, Download, ChevronUp, ChevronDown, Filter } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

import { applyIssueFix } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';

type Props = {
  code: string;
  report: EnterpriseReport;
  onCodeUpdate?: (newCode: string) => void;
};

export function EnterpriseResultsView({ code, report, onCodeUpdate }: Props) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIssue, setSelectedIssue] = useState<EnterpriseIssue | null>(null);
  const [isFixing, setIsFixing] = useState(false);
  const [issueSearch, setIssueSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const { toast } = useToast();

  const allIssues = report.issues || [];
  const filteredIssues = allIssues.filter(issue => {
    const matchSearch = !issueSearch || (
      issue.ruleId?.toLowerCase().includes(issueSearch.toLowerCase()) ||
      issue.category?.toLowerCase().includes(issueSearch.toLowerCase()) ||
      issue.explanation?.what?.toLowerCase().includes(issueSearch.toLowerCase())
    );
    const matchSeverity = severityFilter === 'all' || issue.severity === severityFilter;
    return matchSearch && matchSeverity;
  });

  const getGradeColor = (grade: string) => {
    if (grade.includes('A')) return 'text-green-500';
    if (grade.includes('B')) return 'text-blue-500';
    if (grade.includes('C')) return 'text-yellow-500';
    if (grade.includes('D')) return 'text-orange-500';
    return 'text-red-500';
  };

  const handleApplyFix = async () => {
    if (!selectedIssue || !selectedIssue.suggestedFix) return;
    setIsFixing(true);
    try {
      const result = await applyIssueFix({
        code,
        issueId: selectedIssue.id,
        suggestedFix: selectedIssue.suggestedFix,
        snippet: selectedIssue.snippet,
        line: selectedIssue.line
      });
      if (result.success) {
        toast({ title: "Fix Applied", description: "Successfully updated source code." });
        if (onCodeUpdate) onCodeUpdate(result.fixedCode);
      } else {
        toast({ title: "Fix Failed", description: result.explanation, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Fix Error", description: err.message, variant: "destructive" });
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation / Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-card border border-border/50 shadow-sm">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className={`text-4xl font-black ${getGradeColor(report.healthDashboard.overallGrade)}`}>
              {report.healthDashboard.overallGrade}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold">Overall Health</span>
              <span className="text-xs text-muted-foreground">Enterprise Grade</span>
            </div>
          </div>
          <div className="h-10 w-px bg-border/50" />
          <div className="flex gap-4">
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">Issues Found</span>
              <span className="text-lg font-bold">{report.issues?.length || 0}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">Tech Debt</span>
              <span className="text-lg font-bold">{report.estimatedRefactoringHours} hrs</span>
            </div>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => {
            const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'codeguardian-report.json'; a.click();
            URL.revokeObjectURL(url);
          }}>
            <Download className="h-4 w-4 mr-2" /> Download
          </Button>
          <Button variant="default" size="sm"><Sparkles className="h-4 w-4 mr-2" /> Auto-Fix All</Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start border-b border-border/50 rounded-none bg-transparent h-auto p-0 mb-6 gap-6">
          <TabsTrigger value="dashboard" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent px-0 pb-3 pt-2">
            <LayoutDashboard className="h-4 w-4 mr-2" /> Health Dashboard
          </TabsTrigger>
          <TabsTrigger value="issues" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent px-0 pb-3 pt-2">
            <Search className="h-4 w-4 mr-2" /> Interactive Review
          </TabsTrigger>
          <TabsTrigger value="metrics" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none bg-transparent px-0 pb-3 pt-2">
            <Activity className="h-4 w-4 mr-2" /> Analytics & Visuals
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="bg-card border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4" /> Security Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-2 mb-2">
                  <span className="text-3xl font-bold">{report.healthDashboard.securityScore}</span>
                  <span className="text-sm text-muted-foreground mb-1">/ 100</span>
                </div>
                <Progress value={report.healthDashboard.securityScore} className="h-2" />
              </CardContent>
            </Card>
            <Card className="bg-card border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <Zap className="h-4 w-4" /> Performance Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-2 mb-2">
                  <span className="text-3xl font-bold">{report.healthDashboard.performanceScore}</span>
                  <span className="text-sm text-muted-foreground mb-1">/ 100</span>
                </div>
                <Progress value={report.healthDashboard.performanceScore} className="h-2" />
              </CardContent>
            </Card>
            <Card className="bg-card border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <Target className="h-4 w-4" /> Architecture Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-2 mb-2">
                  <span className="text-3xl font-bold">{report.healthDashboard.architectureScore}</span>
                  <span className="text-sm text-muted-foreground mb-1">/ 100</span>
                </div>
                <Progress value={report.healthDashboard.architectureScore} className="h-2" />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-border/50 bg-card">
              <CardHeader>
                <CardTitle>Top Priorities</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {(report.topPriorities || []).map((priority, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="mt-1 h-2 w-2 rounded-full bg-destructive flex-shrink-0" />
                      <span className="text-sm font-medium">{priority}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card className="border-border/50 bg-card">
              <CardHeader>
                <CardTitle>Quick Wins</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {(report.quickWins || []).map((win, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="mt-1 h-2 w-2 rounded-full bg-green-500 flex-shrink-0" />
                      <span className="text-sm font-medium">{win}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="issues" className="h-[600px] border rounded-xl overflow-hidden flex bg-card">
          <div className="w-1/3 border-r border-border/50 flex flex-col h-full bg-background/30">
            {/* Issue Search + Filter */}
            <div className="p-3 border-b border-border/50 space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={issueSearch}
                  onChange={e => setIssueSearch(e.target.value)}
                  placeholder="Search issues..."
                  className="pl-8 h-8 text-xs bg-background/50 border-border/50"
                />
              </div>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="h-7 text-xs bg-background/50 border-border/50">
                  <Filter className="h-3 w-3 mr-1.5" />
                  <SelectValue placeholder="All Severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
              <div className="text-[10px] text-muted-foreground">
                Showing {filteredIssues.length} of {allIssues.length} issues
              </div>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1.5">
                {filteredIssues.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No issues match your search.
                  </div>
                ) : filteredIssues.map((issue) => (
                  <button
                    key={issue.id}
                    onClick={() => setSelectedIssue(issue)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      selectedIssue?.id === issue.id
                        ? 'bg-primary/10 border-primary/50'
                        : 'bg-background hover:bg-accent border-border/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Badge variant="outline" className={
                        issue.severity === 'Critical' ? 'border-destructive text-destructive' :
                        issue.severity === 'High' ? 'border-orange-500 text-orange-500' :
                        'border-blue-500 text-blue-500'
                      }>
                        {issue.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">Line {issue.line}</span>
                    </div>
                    <div className="font-medium text-sm truncate">{issue.ruleId}</div>
                    <div className="text-xs text-muted-foreground mt-1 truncate">{issue.category}</div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
          
          <div className="w-2/3 h-full bg-background">
            {selectedIssue ? (
              <ScrollArea className="h-full">
                <div className="p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{selectedIssue.ruleId}</h3>
                      <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1"><FileCode className="h-4 w-4" /> {selectedIssue.file}</span>
                        <span>•</span>
                        <span>Function: <code className="text-primary">{selectedIssue.function}</code></span>
                        <span>•</span>
                        <span>Confidence: {selectedIssue.confidence}%</span>
                      </div>
                    </div>
                    {selectedIssue.suggestedFix && (
                      <Button variant="default" className="gap-2" onClick={handleApplyFix} disabled={isFixing}>
                        {isFixing ? <span className="animate-spin text-xl leading-none">⟳</span> : <Sparkles className="h-4 w-4" />}
                        {isFixing ? "Applying..." : "Apply Fix"}
                      </Button>
                    )}
                  </div>
                  
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 font-code text-sm">
                    <pre><code>{selectedIssue.snippet}</code></pre>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">What's wrong?</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{selectedIssue.explanation.what}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Why is it dangerous?</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{selectedIssue.explanation.why}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card col-span-2">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Recommended Solution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">{selectedIssue.explanation.recommendedSolution}</p>
                        {selectedIssue.suggestedFix && (
                          <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20 font-code text-sm">
                            <pre><code>{selectedIssue.suggestedFix}</code></pre>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <Search className="h-12 w-12 mb-4 opacity-20" />
                <p>Select an issue to review details and apply fixes.</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="metrics">
          <Card>
            <CardHeader>
              <CardTitle>Before vs After Analytics</CardTitle>
              <CardDescription>Estimated improvements if all issues are fixed.</CardDescription>
            </CardHeader>
            <CardContent>
               <div className="h-64 flex items-center justify-center border rounded-lg bg-background/50 border-dashed">
                 <span className="text-muted-foreground flex items-center gap-2">
                   <Activity className="h-5 w-5" /> Analytics Visualizations Loading...
                 </span>
               </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
