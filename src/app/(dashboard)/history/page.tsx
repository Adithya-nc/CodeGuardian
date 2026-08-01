'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirebase, useCollection, useMemoFirebase, type WithId } from '@/firebase';
import { collection, query, orderBy, Timestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ShieldCheck, AlertCircle, FileCode2, ShieldAlert, Search, Download, Star, StarOff, Filter, ArrowUpDown, RefreshCw, BarChart2, Eye, LayoutList, CalendarDays, RotateCcw } from 'lucide-react';
import type { Issue, SecurityVulnerability } from '@/lib/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { motion, AnimatePresence } from 'motion/react';

interface AnalysisDoc {
  technicalDebtScore: number;
  timestamp: Timestamp;
  issues: Issue[];
  securityVulnerabilities?: SecurityVulnerability[];
  tags?: string[];
  starred?: boolean;
  notes?: string;
}

type SortOption = 'newest' | 'oldest' | 'highest' | 'lowest';
type FilterOption = 'all' | 'starred' | 'critical' | 'high' | 'clean';

const scoreColor = (score: number) => {
  if (score >= 80) return { badge: 'bg-green-500/20 text-green-400 border-green-400/30', text: 'text-green-400' };
  if (score >= 50) return { badge: 'bg-yellow-400/20 text-yellow-400 border-yellow-400/30', text: 'text-yellow-400' };
  return { badge: 'bg-destructive/20 text-destructive border-destructive/30', text: 'text-destructive' };
};

function exportToJSON(analyses: any[]) {
  const blob = new Blob([JSON.stringify(analyses, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `codeguardian-history-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportToMarkdown(analyses: any[]) {
  const md = analyses.map(a => {
    const date = a.timestamp?.toDate().toLocaleString() || 'Unknown date';
    const issues = a.issues?.map((i: Issue) => `- **[${i.severity}]** ${i.title}: ${i.detail}`).join('\n') || 'None';
    const vulns = a.securityVulnerabilities?.map((v: SecurityVulnerability) => `- **[${v.severity}]** ${v.title} (${v.cwe})`).join('\n') || 'None';
    return `## Analysis — ${date}\n\n**Score:** ${a.technicalDebtScore}/100\n\n### Issues\n${issues}\n\n### Security\n${vulns}`;
  }).join('\n\n---\n\n');
  
  const blob = new Blob([`# CodeGuardian Analysis History\n\n${md}`], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `codeguardian-history-${new Date().toISOString().split('T')[0]}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
function exportToCSV(analyses: any[]) {
  const header = ['Date', 'Score', 'Issues', 'Vulnerabilities', 'Critical', 'Starred'];
  const rows = analyses.map(a => [
    a.timestamp?.toDate().toISOString() || '',
    a.technicalDebtScore || 0,
    a.issues?.length || 0,
    a.securityVulnerabilities?.length || 0,
    a.securityVulnerabilities?.filter((v: any) => v.severity === 'Critical').length || 0,
    a.starred ? 'Yes' : 'No',
  ]);
  const csv = [header, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `codeguardian-history-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function HistoryPage() {
  const { user, firestore, isUserLoading } = useFirebase();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  const [showFilters, setShowFilters] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');

  const analysesQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, `users/${user.uid}/codeAnalyses`),
      orderBy('timestamp', 'desc')
    );
  }, [user, firestore]);

  const { data: analyses, isLoading, error } = useCollection<AnalysisDoc>(analysesQuery);

  // Filter + sort + search
  const filteredAnalyses = useMemo(() => {
    if (!analyses) return [];
    let result = [...analyses];

    // Search filter
    if (search.trim()) {
      const s = search.toLowerCase();
      result = result.filter(a =>
        a.timestamp?.toDate().toLocaleString().toLowerCase().includes(s) ||
        a.issues?.some((i: Issue) => i.title.toLowerCase().includes(s) || i.detail.toLowerCase().includes(s)) ||
        a.securityVulnerabilities?.some((v: SecurityVulnerability) => v.title.toLowerCase().includes(s))
      );
    }

    // Category filter
    if (filter === 'starred') result = result.filter(a => starredIds.has(a.id));
    if (filter === 'critical') result = result.filter(a => a.securityVulnerabilities?.some((v: SecurityVulnerability) => v.severity === 'Critical'));
    if (filter === 'high') result = result.filter(a => a.issues?.some((i: Issue) => i.severity === 'High'));
    if (filter === 'clean') result = result.filter(a => (a.technicalDebtScore || 0) >= 80 && (!a.securityVulnerabilities || a.securityVulnerabilities.length === 0));

    // Score range filter
    result = result.filter(a => {
      const s = a.technicalDebtScore || 0;
      return s >= minScore && s <= maxScore;
    });

    // Sort
    switch (sort) {
      case 'newest':  result.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0)); break;
      case 'oldest':  result.sort((a, b) => (a.timestamp?.seconds || 0) - (b.timestamp?.seconds || 0)); break;
      case 'highest': result.sort((a, b) => (b.technicalDebtScore || 0) - (a.technicalDebtScore || 0)); break;
      case 'lowest':  result.sort((a, b) => (a.technicalDebtScore || 0) - (b.technicalDebtScore || 0)); break;
    }

    return result;
  }, [analyses, search, sort, filter, minScore, maxScore, starredIds]);

  const toggleStar = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setStarredIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleCompare = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else if (next.size < 2) { next.add(id); }
      return next;
    });
  };

  // Stats
  const stats = useMemo(() => {
    if (!analyses || analyses.length === 0) return null;
    const scores = analyses.map(a => a.technicalDebtScore || 0);
    return {
      total: analyses.length,
      avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      best: Math.max(...scores),
      worst: Math.min(...scores),
      criticals: analyses.reduce((sum, a) => sum + (a.securityVulnerabilities?.filter((v: SecurityVulnerability) => v.severity === 'Critical').length || 0), 0),
    };
  }, [analyses]);

  if (isUserLoading || (isLoading && !analyses)) {
    return (
      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl flex flex-col items-center justify-center gap-4 text-center min-h-[400px]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <h2 className="text-xl font-semibold">Loading Analysis History...</h2>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          <Card className="bg-destructive/10 border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive"><AlertCircle /> Error Loading History</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-destructive/80">Could not fetch your analysis history. Run an analysis first to create records.</p>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  const compareItems = compareMode && selectedIds.size === 2
    ? analyses?.filter(a => selectedIds.has(a.id)) || []
    : [];

  return (
    <main className="flex-1 p-4 md:p-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight">Analysis <span className="text-primary">History</span></h1>
            <p className="text-muted-foreground text-sm mt-1">
              {stats ? `${stats.total} analyses · Avg score: ${stats.avg} · Best: ${stats.best} · ${stats.criticals} critical threats` : 'No analyses yet'}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            {/* View Mode Toggle */}
            <div className="flex items-center border border-border/50 rounded-lg overflow-hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('list')}
                className={`h-8 px-3 rounded-none text-xs gap-1.5 ${viewMode === 'list' ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}
              >
                <LayoutList className="h-3.5 w-3.5" /> List
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('timeline')}
                className={`h-8 px-3 rounded-none text-xs gap-1.5 ${viewMode === 'timeline' ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}
              >
                <CalendarDays className="h-3.5 w-3.5" /> Timeline
              </Button>
            </div>

            {analyses && analyses.length > 0 && (
              <>
                <Button variant="outline" size="sm" onClick={() => exportToMarkdown(analyses)} className="gap-2 h-8 text-xs border-border/50">
                  <Download className="h-3 w-3" /> .md
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportToJSON(analyses)} className="gap-2 h-8 text-xs border-border/50">
                  <Download className="h-3 w-3" /> .json
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportToCSV(analyses)} className="gap-2 h-8 text-xs border-border/50">
                  <Download className="h-3 w-3" /> .csv
                </Button>
              </>
            )}
            <Button
              variant={compareMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setCompareMode(!compareMode); setSelectedIds(new Set()); }}
              className="gap-2 h-8 text-xs border-border/50"
            >
              <BarChart2 className="h-3 w-3" />
              {compareMode ? 'Exit Compare' : 'Compare'}
            </Button>
          </div>
        </div>

        {/* Compare Mode Banner */}
        <AnimatePresence>
          {compareMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-primary flex items-center gap-2"
            >
              <BarChart2 className="h-4 w-4 flex-shrink-0" />
              {selectedIds.size === 0 && 'Select 2 analyses to compare them side by side.'}
              {selectedIds.size === 1 && 'Select 1 more analysis to compare.'}
              {selectedIds.size === 2 && 'Comparing 2 analyses — view the comparison below.'}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Side-by-side comparison */}
        <AnimatePresence>
          {compareItems.length === 2 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 grid grid-cols-2 gap-4"
            >
              {compareItems.map((item) => {
                const colors = scoreColor(item.technicalDebtScore);
                return (
                  <Card key={item.id} className="bg-card/60 border-primary/20">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{item.timestamp?.toDate().toLocaleString()}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className={`text-5xl font-bold font-code ${colors.text}`}>{item.technicalDebtScore}</div>
                      <div className="text-xs text-muted-foreground">{item.issues?.length || 0} issues · {item.securityVulnerabilities?.length || 0} vulns</div>
                    </CardContent>
                  </Card>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats Summary */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Total', value: stats.total, color: 'text-foreground' },
              { label: 'Avg Score', value: stats.avg, color: scoreColor(stats.avg).text },
              { label: 'Best Score', value: stats.best, color: 'text-green-400' },
              { label: 'Critical', value: stats.criticals, color: 'text-destructive' },
            ].map(({ label, value, color }) => (
              <div key={label} className="p-3 rounded-xl bg-card/40 border border-border/50 text-center">
                <div className={`text-2xl font-bold font-code ${color}`}>{value}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Search + Filters */}
        <div className="flex flex-col gap-3 mb-5">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by date, issue title, or vulnerability..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background/50 border-border/50 h-9"
              />
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
              <SelectTrigger className="w-40 h-9 bg-background/50 border-border/50">
                <ArrowUpDown className="h-3.5 w-3.5 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="highest">Highest Score</SelectItem>
                <SelectItem value="lowest">Lowest Score</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={`h-9 gap-2 border-border/50 ${showFilters ? 'bg-primary/10 border-primary/30 text-primary' : ''}`}
            >
              <Filter className="h-3.5 w-3.5" /> Filters
            </Button>
          </div>

          {/* Expanded filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap gap-2"
              >
                {(['all', 'starred', 'critical', 'high', 'clean'] as FilterOption[]).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      filter === f
                        ? 'bg-primary/20 border-primary/50 text-primary'
                        : 'bg-background/30 border-border/50 text-muted-foreground hover:border-border'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'starred' ? '⭐ Starred' : f === 'critical' ? '🔴 Critical' : f === 'high' ? '🟠 High Issues' : '✅ Clean'}
                  </button>
                ))}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Score:</span>
                  <Input
                    type="number" min="0" max="100" value={minScore}
                    onChange={(e) => setMinScore(Number(e.target.value))}
                    className="w-16 h-7 text-xs bg-background/50 border-border/50"
                  />
                  <span>–</span>
                  <Input
                    type="number" min="0" max="100" value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-16 h-7 text-xs bg-background/50 border-border/50"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Results count */}
        {search || filter !== 'all' ? (
          <p className="text-xs text-muted-foreground mb-3">
            Showing {filteredAnalyses.length} of {analyses?.length || 0} analyses
            {search && ` matching "${search}"`}
          </p>
        ) : null}

        {/* Analysis List */}
        {filteredAnalyses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 text-center min-h-[300px] border-2 border-dashed border-border/30 rounded-xl">
            <FileCode2 className="h-12 w-12 text-muted-foreground opacity-30" />
            <div>
              <h2 className="text-lg font-semibold">{analyses?.length === 0 ? 'No History Yet' : 'No Results Found'}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {analyses?.length === 0
                  ? 'Run your first analysis to start building history.'
                  : 'Try adjusting your search or filters.'}
              </p>
            </div>
            {analyses?.length === 0 && (
              <Button asChild><Link href="/analyzer">Analyze Code</Link></Button>
            )}
          </div>
        ) : (
          <div className="grid gap-3">
            <AnimatePresence>
              {filteredAnalyses.map((analysis, i) => {
                const colors = scoreColor(analysis.technicalDebtScore);
                const hasCritical = analysis.securityVulnerabilities?.some((v: SecurityVulnerability) => v.severity === 'Critical');
                const hasHigh = analysis.issues?.some((i: Issue) => i.severity === 'High');
                const isStarred = starredIds.has(analysis.id);
                const isSelected = selectedIds.has(analysis.id);

                return (
                  <motion.div
                    key={analysis.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Link href={`/history/${analysis.id}`}>
                      <Card className={`hover:border-primary/40 transition-all group cursor-pointer ${
                        isSelected ? 'border-primary/60 bg-primary/5' : 'bg-card/40 backdrop-blur-xl border-border/50'
                      }`}>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">

                            {/* Compare checkbox */}
                            {compareMode && (
                              <button
                                onClick={(e) => toggleCompare(analysis.id, e)}
                                className={`w-5 h-5 rounded border flex-shrink-0 flex items-center justify-center transition-all ${
                                  isSelected ? 'bg-primary border-primary' : 'border-border/50 hover:border-primary'
                                }`}
                              >
                                {isSelected && <span className="text-[10px] text-white font-bold">✓</span>}
                              </button>
                            )}

                            {/* Score */}
                            <div className={`text-3xl font-bold font-code ${colors.text} w-14 text-center flex-shrink-0`}>
                              {analysis.technicalDebtScore}
                            </div>

                            {/* Main info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium">
                                  {analysis.timestamp?.toDate().toLocaleString('en-US', {
                                    month: 'short', day: 'numeric', year: 'numeric',
                                    hour: '2-digit', minute: '2-digit'
                                  })}
                                </span>
                                {hasCritical && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30 bg-destructive/5">
                                          Critical
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent><p>Critical vulnerability detected</p></TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                                {hasHigh && !hasCritical && (
                                  <Badge variant="outline" className="text-[10px] text-orange-400 border-orange-400/30 bg-orange-400/5">High</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {analysis.issues?.length || 0} issues · {analysis.securityVulnerabilities?.length || 0} vulnerabilities
                              </p>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                onClick={(e) => toggleStar(analysis.id, e)}
                                className="p-1.5 rounded hover:bg-background/50 transition-colors"
                              >
                                {isStarred
                                  ? <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                  : <StarOff className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                }
                              </button>
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <Eye className="h-4 w-4 text-muted-foreground" />
                              </div>
                            </div>

                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </main>
  );
}
