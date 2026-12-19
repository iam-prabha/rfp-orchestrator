import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileText, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createServerClient } from '@/lib/supabase';
import { NavbarProfile } from '@/components/navbar-profile';
import { RetryProcessingButton } from '@/components/retry-processing-button';
import { DeleteRfpButton } from '@/components/delete-rfp-button';
import { RfpFileSearch } from '@/components/rfp-file-search';
import { Logo } from '@/components/logo';

export const dynamic = 'force-dynamic';

type DashboardRfp = {
  id: string;
  title: string;
  status: string;
  fileName: string;
  fileSize: number;
  createdAt: string;
  extractionError?: string | null;
  chunkingError?: string | null;
  embeddingError?: string | null;
  chunkCount?: number | null;
};

export default async function DashboardPage() {
  const supabase = createServerClient();
  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data?.user) {
      user = data.user;
    }
  } catch {
    user = null;
  }
  if (!user) redirect('/login');

  const [{ data: profile }, rfpQuery] = await Promise.all([
    supabase.from('profiles').select('username, display_name').eq('id', user.id).maybeSingle(),
    supabase.from('rfps').select('id, title, status, fileName, fileSize, createdAt, extractionError, chunkingError, embeddingError, chunkCount').eq('userId', user.id).order('createdAt', { ascending: false }),
  ]);
  const { data: fallbackRfps } = rfpQuery.error
    ? await supabase.from('rfps').select('id, title, status, fileName, fileSize, createdAt, extractionError').eq('userId', user.id).order('createdAt', { ascending: false })
    : { data: null };
  const rfps = (rfpQuery.data || fallbackRfps) as DashboardRfp[] | null;
  const username = profile?.username || user.email?.split('@')[0] || 'user';
  const searchableFiles = (rfps || []).map((rfp) => ({
    id: rfp.id,
    title: rfp.title,
    fileName: rfp.fileName,
    status: rfp.status,
  }));

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 lg:px-8">
          <Logo href="/dashboard" size="sm" />
          <NavbarProfile username={username} displayName={profile?.display_name} email={user.email || ''} />
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
              Welcome back, @{username}
            </h1>
            <p className="mt-2 max-w-[48ch] text-[0.9375rem] leading-7 text-muted-foreground">
              Pick up a questionnaire, or start a new response workspace.
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/dashboard/rfp/new">
              <Upload className="h-4 w-4" /> New RFP
            </Link>
          </Button>
        </div>

        <RfpFileSearch files={searchableFiles} />

        <section className="mt-14" aria-labelledby="rfps-heading">
          <div className="flex items-baseline justify-between border-b border-border pb-3">
            <h2 id="rfps-heading" className="text-[0.9375rem] font-semibold text-ink">
              Your RFPs
            </h2>
            {rfps && rfps.length > 0 && (
              <p className="text-xs tabular-nums text-muted-foreground">
                {rfps.length} {rfps.length === 1 ? 'document' : 'documents'}
              </p>
            )}
          </div>

          {rfps && rfps.length > 0 ? (
            <ul className="divide-y divide-border">
              {rfps.map((rfp) => (
                <li key={rfp.id} className="py-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="truncate font-medium text-foreground">{rfp.title}</p>
                        <StatusPill status={rfp.status} chunkCount={rfp.chunkCount} />
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums text-muted-foreground">
                        <span>{formatFileSize(rfp.fileSize)}</span>
                        <span className="h-3 w-px bg-border" aria-hidden="true" />
                        <span>{formatDate(rfp.createdAt)}</span>
                        {rfp.status === 'ready' && typeof rfp.chunkCount === 'number' && rfp.chunkCount > 0 && (
                          <>
                            <span className="h-3 w-px bg-border" aria-hidden="true" />
                            <span>{rfp.chunkCount} sections indexed</span>
                          </>
                        )}
                      </p>

                      {rfp.status === 'ready' && rfp.chunkCount !== 0 && (
                        <Link
                          href={`/dashboard/rfp/${rfp.id}/review`}
                          className="mt-2 inline-flex text-sm font-medium text-ink underline-offset-4 hover:underline"
                        >
                          Review and draft
                        </Link>
                      )}

                      {rfp.status === 'ready' && rfp.chunkCount === 0 && (
                        <div className="mt-2">
                          <p className="text-sm text-attention">
                            {rfp.extractionError || 'No readable text was extracted from this document.'}
                          </p>
                          <div className="mt-2">
                            <RetryProcessingButton rfpId={rfp.id} />
                          </div>
                        </div>
                      )}

                      {rfp.status === 'failed' && (
                        <div className="mt-2">
                          <p className="text-sm text-destructive">
                            {rfp.extractionError || rfp.chunkingError || rfp.embeddingError || 'Processing failed.'}
                          </p>
                          <div className="mt-2">
                            <RetryProcessingButton rfpId={rfp.id} />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <DeleteRfpButton rfpId={rfp.id} title={rfp.title} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 border border-dashed border-border bg-card px-8 py-14 text-center">
              <FileText className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl text-ink">No RFPs yet</h3>
              <p className="mx-auto mt-2 max-w-[42ch] text-sm leading-6 text-muted-foreground">
                Upload your first questionnaire to create a response workspace.
              </p>
              <Button asChild className="mt-6">
                <Link href="/dashboard/rfp/new">Upload an RFP</Link>
              </Button>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function StatusPill({ status, chunkCount }: { status: string; chunkCount?: number | null }) {
  const noChunks = status === 'ready' && chunkCount === 0;
  const tone =
    status === 'failed' || noChunks
      ? 'text-destructive'
      : status === 'ready'
        ? 'text-verified'
        : 'text-attention';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {noChunks ? 'No readable text' : statusLabel(status)}
    </span>
  );
}

function statusLabel(status: string) {
  return ({ uploaded: 'Uploaded', processing: 'Processing', processed: 'Processing', ready: 'Ready for retrieval', failed: 'Failed' } as Record<string, string>)[status] || status;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value));
}
