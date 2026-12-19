'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FileText, Search } from 'lucide-react';

export type SearchableFile = {
  id: string;
  title: string;
  fileName: string;
  status: string;
};

export function RfpFileSearch({ files }: { files: SearchableFile[] }) {
  const [query, setQuery] = useState('');
  const trimmedQuery = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!trimmedQuery) return [];
    return files.filter(
      (file) =>
        file.title.toLowerCase().includes(trimmedQuery) ||
        file.fileName.toLowerCase().includes(trimmedQuery)
    );
  }, [files, trimmedQuery]);

  return (
    <section className="mt-10" aria-labelledby="file-search-heading">
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 id="file-search-heading" className="text-[0.9375rem] font-semibold text-ink">
          Search your documents
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Find an uploaded file by its name.
        </p>

        <div className="relative mt-5">
          <label htmlFor="file-search-query" className="sr-only">
            Search query
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="file-search-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. security-questionnaire.pdf"
            className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
        </div>

        {trimmedQuery && (
          <div className="mt-5" aria-live="polite">
            {matches.length === 0 ? (
              <p className="rounded-sm bg-muted px-3 py-3 text-sm text-muted-foreground">
                No files match “{query.trim()}”.
              </p>
            ) : (
              <>
                <p className="text-xs font-medium tabular-nums text-muted-foreground">
                  {matches.length} matching {matches.length === 1 ? 'file' : 'files'}
                </p>
                <ul className="mt-2 divide-y divide-border border-t border-border">
                  {matches.map((file) => (
                    <li key={file.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {file.title}
                          </span>
                          {file.fileName !== file.title && (
                            <span className="block truncate text-xs text-muted-foreground">
                              {file.fileName}
                            </span>
                          )}
                        </span>
                      </div>
                      {file.status === 'ready' ? (
                        <Link
                          href={`/dashboard/rfp/${file.id}/review`}
                          className="shrink-0 text-sm font-medium text-ink underline-offset-4 hover:underline"
                        >
                          Open
                        </Link>
                      ) : (
                        <span className="shrink-0 text-xs capitalize text-muted-foreground">
                          {file.status}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
