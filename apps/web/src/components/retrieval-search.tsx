'use client';

import { FormEvent, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase';

type SearchDocument = { id: string; title: string };
type SearchResult = { id: string; documentId: string; text: string; startOffset: number; endOffset: number; similarityScore: number };

function getMatchLabel(score: number) {
  if (score >= 0.35) return 'High match';
  if (score >= 0.22) return 'Good match';
  return 'Relevant';
}

export function RetrievalSearch({ documents }: { documents: SearchDocument[] }) {
  const [query, setQuery] = useState('');
  const [selectedRfpId, setSelectedRfpId] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setError('Enter a question or phrase to search.');
      setResults([]);
      setSearched(false);
      return;
    }
    setIsSearching(true);
    setError(null);
    setSearched(true);
    try {
      const { data } = await createClient().auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error('Your session expired. Sign in again to search.');
      const response = await fetch('/api/retrieval/search', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmedQuery, rfpId: selectedRfpId || undefined }),
      });
      const payload = await response.json() as { results?: SearchResult[]; notice?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Search failed.');
      setNotice(payload.notice || null);
      setResults(payload.results || []);
    } catch (searchError) {
      setResults([]);
      setNotice(null);
      setError(searchError instanceof Error ? searchError.message : 'Search failed.');
    } finally {
      setIsSearching(false);
    }
  }

  function clearSearch() {
    setQuery('');
    setResults([]);
    setError(null);
    setNotice(null);
    setSearched(false);
  }

  return (
    <section className="mt-10" aria-labelledby="retrieval-heading">
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="retrieval-heading" className="text-[0.9375rem] font-semibold text-ink">
              Search your documents
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Ask a question to find the most relevant sections across your ready documents.
            </p>
          </div>
          {searched && (
            <Button type="button" variant="ghost" size="sm" onClick={clearSearch} aria-label="Clear search" className="shrink-0 text-muted-foreground">
              <X className="h-4 w-4" /> Clear
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="retrieval-query" className="sr-only">Search query</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="retrieval-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. What are the security requirements?"
              className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
              disabled={isSearching}
            />
          </div>
          <label htmlFor="retrieval-rfp" className="sr-only">Limit search to a document</label>
          <select
            id="retrieval-rfp"
            value={selectedRfpId}
            onChange={(event) => setSelectedRfpId(event.target.value)}
            className="h-10 rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
            disabled={isSearching}
          >
            <option value="">All ready documents</option>
            {documents.map((document) => (
              <option key={document.id} value={document.id}>{document.title}</option>
            ))}
          </select>
          <Button type="submit" disabled={isSearching} className="shrink-0">
            {isSearching && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSearching ? 'Searching…' : 'Search'}
          </Button>
        </form>

        {error && <p role="alert" className="mt-4 rounded-sm border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-sm border border-attention/20 bg-attention/5 px-3 py-2 text-sm text-attention">{notice}</p>}
        {searched && !isSearching && !error && !notice && results.length === 0 && (
          <p className="mt-5 rounded-sm bg-muted px-3 py-3 text-sm text-muted-foreground">
            No matching sections were found. Try a broader search term.
          </p>
        )}

        {results.length > 0 && (
          <div className="mt-6 space-y-3" aria-live="polite">
            <p className="text-xs font-medium tabular-nums text-muted-foreground">
              {results.length} matching {results.length === 1 ? 'section' : 'sections'}
            </p>
            {results.map((result) => (
              <article key={result.id} className="border-t border-border pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {documents.find((document) => document.id === result.documentId)?.title || 'RFP document'}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {getMatchLabel(result.similarityScore)} · {Math.round(result.similarityScore * 100)}% · characters {result.startOffset}–{result.endOffset}
                  </p>
                </div>
                <p className="prose-answer mt-2 whitespace-pre-wrap text-muted-foreground">{result.text}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
