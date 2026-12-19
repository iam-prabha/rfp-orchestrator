'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Edit3,
  RefreshCw,
  Check,
  X,
  FileSpreadsheet,
  FileText,
  Loader2,
  Search,
  BookOpen,
  Square,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AnswerText } from '@/components/answer-text';
import { createClient } from '@/lib/supabase';

interface QuestionWithAnswer {
  id: string;
  rfp_id: string;
  question_text: string;
  section: string;
  question_order: number;
  question_type: string;
  answer?: {
    id: string;
    generatedAnswer: string;
    finalAnswer?: string | null;
    confidenceScore: number;
    status: 'generated' | 'reviewing' | 'approved' | 'rejected';
    sources?: Array<{ documentTitle: string; chunkText: string }>;
  } | null;
}

type ReviewFilter = 'all' | 'reviewing' | 'unanswered' | 'approved';

function confidenceMeta(score: number) {
  if (score < 60) return { label: 'Low confidence', tone: 'text-destructive', dot: 'bg-destructive' };
  if (score < 80) return { label: 'Moderate confidence', tone: 'text-attention', dot: 'bg-attention' };
  return { label: 'High confidence', tone: 'text-verified', dot: 'bg-verified' };
}

function answerStatus(a: QuestionWithAnswer['answer']) {
  if (!a) return { label: 'Unanswered', tone: 'text-muted-foreground', dot: 'border border-input bg-transparent' };
  if (a.status === 'approved') return { label: 'Approved', tone: 'text-verified', dot: 'bg-verified' };
  if (a.status === 'rejected') return { label: 'Rejected', tone: 'text-destructive', dot: 'bg-destructive' };
  return { label: 'Needs review', tone: 'text-attention', dot: 'bg-attention' };
}

export default function RfpReviewPage({ params }: { params: { id: string } }) {
  const [rfpTitle, setRfpTitle] = useState<string>('RFP Document');
  const [questions, setQuestions] = useState<QuestionWithAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReviewFilter>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const batchCancelRef = useRef(false);

  const getAuthHeaders = useCallback(async (): Promise<HeadersInit> => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getSession();
      if (error && (error.message?.includes('Refresh Token') || error.message?.includes('refresh_token'))) {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore
        }
        return {};
      }
      const token = data?.session?.access_token;
      if (token) return { Authorization: `Bearer ${token}` };
    } catch {
      // fallback
    }
    return {};
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = await getAuthHeaders();

      const supabase = createClient();
      const { data: rfpData } = await supabase
        .from('rfps')
        .select('title')
        .eq('id', params.id)
        .maybeSingle();
      if (rfpData?.title) setRfpTitle(rfpData.title);

      const res = await fetch(`/api/rfps/${params.id}/questions`, { headers });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: string };
        throw new Error(payload.error || 'Failed to load questions');
      }
      const data = (await res.json()) as { questions: QuestionWithAnswer[] };
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching questions');
    } finally {
      setLoading(false);
    }
  }, [params.id, getAuthHeaders]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const stats = useMemo(() => {
    const total = questions.length;
    const answered = questions.filter((q) => !!q.answer).length;
    const approved = questions.filter((q) => q.answer?.status === 'approved').length;
    const rejected = questions.filter((q) => q.answer?.status === 'rejected').length;
    const reviewing = questions.filter(
      (q) => q.answer && (q.answer.status === 'reviewing' || q.answer.status === 'generated')
    ).length;
    const unanswered = total - answered;
    return { total, answered, approved, rejected, reviewing, unanswered };
  }, [questions]);

  const sections = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => {
      if (q.section) set.add(q.section);
    });
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesQuestion = q.question_text.toLowerCase().includes(query);
        const matchesAnswer =
          (q.answer?.finalAnswer || q.answer?.generatedAnswer || '').toLowerCase().includes(query);
        const matchesSection = q.section.toLowerCase().includes(query);
        if (!matchesQuestion && !matchesAnswer && !matchesSection) return false;
      }

      if (selectedSection !== 'all' && q.section !== selectedSection) return false;

      if (statusFilter === 'unanswered') return !q.answer;
      if (statusFilter === 'approved') return q.answer?.status === 'approved';
      if (statusFilter === 'reviewing') {
        return !!q.answer && (q.answer.status === 'reviewing' || q.answer.status === 'generated');
      }

      return true;
    });
  }, [questions, searchQuery, statusFilter, selectedSection]);

  // Keep a valid selection as filters and data change.
  useEffect(() => {
    if (questions.length === 0) return;
    setSelectedId((current) => {
      if (current && filteredQuestions.some((q) => q.id === current)) return current;
      const firstNeedingReview = filteredQuestions.find(
        (q) => q.answer && q.answer.status !== 'approved'
      );
      return (firstNeedingReview || filteredQuestions[0])?.id ?? null;
    });
  }, [filteredQuestions, questions.length]);

  const selected = useMemo(
    () => questions.find((q) => q.id === selectedId) ?? null,
    [questions, selectedId]
  );
  const selectedIndex = useMemo(
    () => filteredQuestions.findIndex((q) => q.id === selectedId),
    [filteredQuestions, selectedId]
  );

  async function handleAddQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const questionText = newQuestion.trim();
    if (!questionText) {
      setError('Enter a question to add.');
      return;
    }
    setIsAddingQuestion(true);
    setError(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/rfps/${params.id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ questionText }),
      });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: string };
        throw new Error(payload.error || 'Failed to add question');
      }
      const payload = (await res.json()) as { question?: { id: string } };
      setNewQuestion('');
      await loadQuestions();
      if (payload.question?.id) setSelectedId(payload.question.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error adding question');
    } finally {
      setIsAddingQuestion(false);
    }
  }

  async function handleGenerate(qid: string) {
    setGeneratingId(qid);
    setError(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/rfps/${params.id}/questions/${qid}/draft`, {
        method: 'POST',
        headers,
      });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: string };
        throw new Error(payload.error || 'Draft generation failed');
      }
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generating draft');
    } finally {
      setGeneratingId(null);
    }
  }

  async function handleGenerateAllMissing() {
    const unanswered = questions.filter((q) => !q.answer);
    if (unanswered.length === 0) return;

    batchCancelRef.current = false;
    setBatchGenerating(true);
    setBatchProgress({ current: 0, total: unanswered.length });
    setError(null);

    const headers = await getAuthHeaders();
    let failureCount = 0;
    let firstFailure = '';
    for (let i = 0; i < unanswered.length; i++) {
      if (batchCancelRef.current) break;
      const q = unanswered[i];
      setBatchProgress({ current: i + 1, total: unanswered.length });
      setGeneratingId(q.id);
      try {
        const res = await fetch(`/api/rfps/${params.id}/questions/${q.id}/draft`, {
          method: 'POST',
          headers,
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          failureCount += 1;
          if (!firstFailure) firstFailure = payload.error || 'Draft generation failed.';
        }
      } catch (err) {
        console.error(`Failed to generate draft for question ${q.id}:`, err);
        failureCount += 1;
        if (!firstFailure) firstFailure = err instanceof Error ? err.message : 'Draft generation failed.';
      }
    }

    setGeneratingId(null);
    setBatchGenerating(false);
    await loadQuestions();
    if (failureCount > 0) {
      setError(
        `${failureCount} ${failureCount === 1 ? 'question' : 'questions'} failed to draft${firstFailure ? `: ${firstFailure}` : '.'}`
      );
    }
  }

  function stopBatch() {
    batchCancelRef.current = true;
  }

  async function handleReviewAction(
    answerId: string,
    status: 'approved' | 'rejected' | 'reviewing',
    finalAnswer?: string
  ) {
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/answers/${answerId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status, finalAnswer }),
      });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: string };
        throw new Error(payload.error || 'Review action failed');
      }
      setEditingId(null);
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error submitting review');
    }
  }

  function handleExport(format: 'docx' | 'xlsx') {
    window.open(`/api/rfps/${params.id}/export?format=${format}`, '_blank');
  }

  function toggleSources(questionId: string) {
    setExpandedSources((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  function selectRelative(offset: number) {
    if (filteredQuestions.length === 0) return;
    const base = selectedIndex === -1 ? 0 : selectedIndex;
    const next = Math.min(Math.max(base + offset, 0), filteredQuestions.length - 1);
    setSelectedId(filteredQuestions[next].id);
    setEditingId(null);
  }

  // Keyboard triage: j/k move, a approve, r reject, e edit, Escape cancel.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (typing) {
        if (event.key === 'Escape') setEditingId(null);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!selected || !selected.answer) {
        if (event.key === 'j') selectRelative(1);
        if (event.key === 'k') selectRelative(-1);
        return;
      }
      const answer = selected.answer;
      if (event.key === 'j') {
        event.preventDefault();
        selectRelative(1);
      } else if (event.key === 'k') {
        event.preventDefault();
        selectRelative(-1);
      } else if (event.key === 'a' && answer.status !== 'approved') {
        event.preventDefault();
        handleReviewAction(answer.id, 'approved');
      } else if (event.key === 'r' && answer.status !== 'rejected') {
        event.preventDefault();
        handleReviewAction(answer.id, 'rejected');
      } else if (event.key === 'e') {
        event.preventDefault();
        setEditingId(answer.id);
        setEditText(answer.finalAnswer || answer.generatedAnswer);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, selectedIndex, filteredQuestions]);

  const approvedPercent = stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 0;

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to workspace"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{rfpTitle}</p>
            <p className="text-[11px] tabular-nums text-muted-foreground">
              {stats.approved} of {stats.total} approved
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('xlsx')}
            className="h-8 px-2.5 text-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">XLSX</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('docx')}
            className="h-8 px-2.5 text-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">DOCX</span>
          </Button>
          {batchGenerating ? (
            <Button size="sm" variant="outline" onClick={stopBatch} className="h-8 gap-1.5 text-xs">
              <Square className="h-3 w-3 fill-current" />
              Stop ({batchProgress.current}/{batchProgress.total})
            </Button>
          ) : (
            stats.unanswered > 0 && (
              <Button
                size="sm"
                onClick={handleGenerateAllMissing}
                disabled={generatingId !== null}
                className="h-8 gap-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Draft {stats.unanswered} missing
              </Button>
            )
          )}
        </div>
      </header>

      {/* Single deliberate motion: readiness fills in as answers get approved. */}
      <div
        className="h-0.5 w-full shrink-0 bg-muted"
        role="progressbar"
        aria-label="Proposal readiness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={approvedPercent}
      >
        <div
          className="h-full bg-verified transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${approvedPercent}%` }}
        />
      </div>

      {loading ? (
        <div
          className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)]"
          aria-busy="true"
        >
          <aside className="flex min-h-0 flex-col border-b border-border bg-card lg:border-b-0 lg:border-r">
            <div className="shrink-0 space-y-3 border-b border-border p-4">
              <div className="skeleton h-9 w-full rounded-md" />
              <div className="skeleton h-5 w-2/3" />
            </div>
            <ul className="divide-y divide-border">
              {Array.from({ length: 7 }).map((_, index) => (
                <li key={index} className="px-4 py-3">
                  <div className="skeleton h-3.5 w-11/12" />
                  <div className="skeleton mt-2 h-3 w-1/3" />
                </li>
              ))}
            </ul>
          </aside>
          <div className="px-6 py-8 sm:px-10 sm:py-10">
            <div className="max-w-measure">
              <div className="skeleton h-3 w-48" />
              <div className="skeleton mt-4 h-8 w-4/5" />
              <div className="skeleton mt-2 h-8 w-3/5" />
              <div className="skeleton mt-8 h-44 w-full rounded-lg" />
            </div>
          </div>
          <span className="sr-only">Loading questionnaire…</span>
        </div>
      ) : questions.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <div className="w-full max-w-md text-center">
            <BookOpen className="mx-auto h-6 w-6 text-muted-foreground" />
            <h1 className="mt-4 font-display text-2xl text-ink">No questions yet</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Add a question to start drafting a grounded answer from your documents.
            </p>
            <AddQuestionForm
              value={newQuestion}
              onChange={setNewQuestion}
              onSubmit={handleAddQuestion}
              isAdding={isAddingQuestion}
              className="mt-6 text-left"
            />
            <Button asChild variant="outline" className="mt-4">
              <Link href="/dashboard">Back to workspace</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)]">
          {/* Left rail: triage list */}
          <aside className="flex max-h-[42vh] min-h-0 flex-col border-b border-border bg-card lg:max-h-none lg:border-b-0 lg:border-r">
            <div className="shrink-0 space-y-3 border-b border-border p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search questions and answers"
                  aria-label="Search questions and answers"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-card pl-8 pr-3 text-[13px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
                />
              </div>

              <div className="grid grid-cols-4 gap-1" role="group" aria-label="Filter by status">
                {(
                  [
                    ['all', 'All', stats.total],
                    ['reviewing', 'Review', stats.reviewing],
                    ['unanswered', 'Missing', stats.unanswered],
                    ['approved', 'Approved', stats.approved],
                  ] as Array<[ReviewFilter, string, number]>
                ).map(([value, label, count]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={statusFilter === value}
                    onClick={() => setStatusFilter(value)}
                    className={`rounded-sm px-1 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                      statusFilter === value
                        ? 'bg-ink text-paper'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {label} {count}
                  </button>
                ))}
              </div>

              {sections.length > 1 && (
                <select
                  aria-label="Filter by section"
                  value={selectedSection}
                  onChange={(event) => setSelectedSection(event.target.value)}
                  className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                >
                  <option value="all">All sections ({sections.length})</option>
                  {sections.map((section) => (
                    <option key={section} value={section}>
                      {section}
                    </option>
                  ))}
                </select>
              )}

              <AddQuestionForm
                value={newQuestion}
                onChange={setNewQuestion}
                onSubmit={handleAddQuestion}
                isAdding={isAddingQuestion}
              />
            </div>

            <nav className="min-h-0 flex-1 overflow-y-auto" aria-label="Questions">
              {filteredQuestions.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-muted-foreground">Nothing matches these filters.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setSelectedSection('all');
                    }}
                    className="mt-2 text-xs font-medium text-ink underline underline-offset-4"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {filteredQuestions.map((q) => {
                    const a = q.answer;
                    const isSelected = q.id === selectedId;
                    const status = answerStatus(a);
                    const confidence = Math.round(a?.confidenceScore ?? 0);
                    return (
                      <li key={q.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(q.id);
                            setEditingId(null);
                          }}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors ${
                            isSelected
                              ? 'bg-accent shadow-[inset_2px_0_0_0_hsl(var(--ink))]'
                              : 'hover:bg-accent/50'
                          }`}
                        >
                          <span className="w-5 shrink-0 pt-0.5 text-right text-[11px] tabular-nums text-muted-foreground">
                            {q.question_order}
                          </span>
                          <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${status.dot}`} aria-hidden="true" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-[13px] leading-5 text-foreground">
                              {q.question_text}
                            </span>
                            <span className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <span className="truncate">{q.section || 'General'}</span>
                              {a && <span className="shrink-0 tabular-nums">{confidence}%</span>}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </nav>
          </aside>

          {/* Right pane: the selected question */}
          <section className="min-h-0 overflow-y-auto" aria-label="Selected question">
            {selected ? (
              <QuestionPane
                question={selected}
                isGenerating={generatingId === selected.id}
                batchGenerating={batchGenerating}
                editing={!!selected.answer && editingId === selected.answer.id}
                editText={editText}
                onEditTextChange={setEditText}
                onStartEdit={() => {
                  if (!selected.answer) return;
                  setEditingId(selected.answer.id);
                  setEditText(selected.answer.finalAnswer || selected.answer.generatedAnswer);
                }}
                onCancelEdit={() => setEditingId(null)}
                onGenerate={() => handleGenerate(selected.id)}
                onReview={handleReviewAction}
                sourcesOpen={!!expandedSources[selected.id]}
                onToggleSources={() => toggleSources(selected.id)}
              />
            ) : (
              <div className="flex h-full items-center justify-center p-10 text-sm text-muted-foreground">
                Select a question to review.
              </div>
            )}
          </section>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md border border-destructive/25 bg-card px-4 py-2.5 text-sm text-destructive shadow-lg"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="max-w-md">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}
    </main>
  );
}

function QuestionPane({
  question,
  isGenerating,
  batchGenerating,
  editing,
  editText,
  onEditTextChange,
  onStartEdit,
  onCancelEdit,
  onGenerate,
  onReview,
  sourcesOpen,
  onToggleSources,
}: {
  question: QuestionWithAnswer;
  isGenerating: boolean;
  batchGenerating: boolean;
  editing: boolean;
  editText: string;
  onEditTextChange: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onGenerate: () => void;
  onReview: (answerId: string, status: 'approved' | 'rejected' | 'reviewing', finalAnswer?: string) => void;
  sourcesOpen: boolean;
  onToggleSources: () => void;
}) {
  const a = question.answer;
  const status = answerStatus(a);
  const confidence = Math.round(a?.confidenceScore ?? 0);
  const conf = confidenceMeta(confidence);
  const hasSources = !!a?.sources && a.sources.length > 0;
  const busy = isGenerating || batchGenerating;

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 px-6 py-8 sm:px-10 sm:py-10">
        <div className="max-w-measure">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              Question {question.question_order}
            </span>
            {question.section && (
              <Badge variant="secondary">{question.section}</Badge>
            )}
            {question.question_type && (
              <Badge variant="outline">{question.question_type}</Badge>
            )}
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${status.tone}`}>
              <span className={`h-2 w-2 rounded-full ${status.dot}`} aria-hidden="true" />
              {status.label}
            </span>
            {a && (
              <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${conf.tone}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${conf.dot}`} aria-hidden="true" />
                {conf.label} <span className="tabular-nums">{confidence}%</span>
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-2xl leading-snug tracking-tight text-ink sm:text-[1.875rem]">
            {question.question_text}
          </h1>

          <div className="mt-8">
            {!a ? (
              <div className="rounded-lg border border-dashed border-input bg-card px-6 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  No response has been drafted for this question yet.
                </p>
                <Button
                  onClick={onGenerate}
                  disabled={busy}
                  className="mt-4"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Generate AI answer
                    </>
                  )}
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">
                  Grounded in your approved documents.
                </p>
              </div>
            ) : editing ? (
              <div className="rounded-lg border border-ring/40 bg-card p-5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="edit-answer"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Edit proposed response
                  </label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {editText.length} characters
                  </span>
                </div>
                <textarea
                  id="edit-answer"
                  autoFocus
                  className="mt-3 w-full resize-y rounded-md border border-input bg-card p-3 text-[0.9375rem] leading-7 text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
                  rows={7}
                  value={editText}
                  onChange={(event) => onEditTextChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && a) {
                      event.preventDefault();
                      onReview(a.id, 'approved', editText);
                    }
                  }}
                  placeholder="Type or revise the answer…"
                />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-muted-foreground">
                    <kbd className="rounded-sm border border-border px-1.5 py-0.5 font-sans">Esc</kbd> cancel{' '}
                    <kbd className="ml-2 rounded-sm border border-border px-1.5 py-0.5 font-sans">⌘↵</kbd> save and approve
                  </p>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={onCancelEdit}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onReview(a.id, 'reviewing', editText)}
                    >
                      Save draft
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => onReview(a.id, 'approved', editText)}
                      className="bg-verified text-verified-foreground hover:bg-verified/90"
                    >
                      <Check className="h-3.5 w-3.5" /> Save and approve
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <article className="rounded-lg border border-border bg-card p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Proposed response
                    </p>
                    {a.finalAnswer && <Badge variant="outline">Edited by a reviewer</Badge>}
                  </div>
                  <div className="mt-4">
                    <AnswerText value={a.finalAnswer || a.generatedAnswer} />
                  </div>
                </article>

                {hasSources && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={onToggleSources}
                      aria-expanded={sourcesOpen}
                      className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      Grounded in {a.sources!.length}{' '}
                      {a.sources!.length === 1 ? 'source' : 'sources'}
                      {sourcesOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </button>

                    {sourcesOpen && (
                      <ol className="mt-3 space-y-3">
                        {a.sources!.map((source, index) => (
                          <li
                            key={index}
                            className="rounded-md border border-border bg-card p-4"
                          >
                            <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                              <span className="tabular-nums text-muted-foreground">
                                {index + 1}
                              </span>
                              {source.documentTitle}
                            </p>
                            <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
                              {source.chunkText}
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sticky action bar */}
      {a && !editing && (
        <div className="sticky bottom-0 border-t border-border bg-card/95 backdrop-blur">
          <div className="mx-auto flex max-w-measure flex-wrap items-center justify-between gap-3 px-6 py-3 sm:px-10">
            <div className="flex flex-wrap items-center gap-2">
              {a.status !== 'approved' && (
                <Button
                  size="sm"
                  onClick={() => onReview(a.id, 'approved')}
                  className="bg-verified text-verified-foreground hover:bg-verified/90"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={onStartEdit}>
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </Button>
              {a.status !== 'rejected' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReview(a.id, 'rejected')}
                  className="border-destructive/25 text-destructive hover:bg-destructive/5 hover:text-destructive"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <p className="hidden items-center gap-1.5 text-[11px] text-muted-foreground xl:flex">
                <Shortcut>j</Shortcut>
                <Shortcut>k</Shortcut> move
                <Shortcut>a</Shortcut> approve
                <Shortcut>e</Shortcut> edit
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={onGenerate}
                disabled={busy}
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {isGenerating ? 'Regenerating…' : 'Regenerate'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <span className="sr-only" role="status">
        {a ? status.label : 'Unanswered'}
      </span>
    </div>
  );
}

function AddQuestionForm({
  value,
  onChange,
  onSubmit,
  isAdding,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  isAdding: boolean;
  className?: string;
}) {
  return (
    <form onSubmit={onSubmit} className={`flex gap-2 ${className}`}>
      <label htmlFor="new-question" className="sr-only">
        Add a question
      </label>
      <input
        id="new-question"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Add a question…"
        disabled={isAdding}
        className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-[13px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
      />
      <Button type="submit" size="sm" disabled={isAdding} className="h-9 shrink-0 px-2.5">
        {isAdding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
        <span className="sr-only sm:not-sr-only">Add</span>
      </Button>
    </form>
  );
}

function Shortcut({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground">
      {children}
    </kbd>
  );
}
