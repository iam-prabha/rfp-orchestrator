'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileUp, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase';
import { Logo } from '@/components/logo';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = {
  pdf: { extension: '.pdf', mimeType: 'application/pdf' },
  docx: { extension: '.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  xlsx: { extension: '.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  txt: { extension: '.txt', mimeType: 'text/plain' },
  md: { extension: '.md', mimeType: 'text/markdown' },
} as const;

type UploadFileType = keyof typeof FILE_TYPES;

function getFileType(file: File): UploadFileType | null {
  const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
  return (Object.entries(FILE_TYPES).find(([, values]) => values.extension === extension || values.mimeType === file.type)?.[0] as UploadFileType | undefined) ?? null;
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function RfpUploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<'uploading' | 'extracting' | 'preparing'>('uploading');

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setError(null);
    if (!selectedFile) {
      setFile(null);
      return;
    }
    if (!getFileType(selectedFile)) {
      setFile(null);
      setError('That file type is not supported. Upload a PDF, DOCX, XLSX, TXT, or Markdown file.');
      return;
    }
    if (selectedFile.size === 0 || selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('Choose a non-empty file under 10 MB.');
      return;
    }
    setFile(selectedFile);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError('Choose an RFP file before uploading.');
      return;
    }

    setError(null);
    setIsUploading(true);
    setUploadStage('uploading');
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    const fileType = getFileType(file);

    if (!user || !fileType) {
      setError('Your session may have expired. Sign in again and choose a supported file.');
      setIsUploading(false);
      return;
    }

    const rfpId = crypto.randomUUID();
    const storagePath = `${user.id}/${rfpId}/${safeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from('rfp-files').upload(storagePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

    if (uploadError) {
      console.error('RFP storage upload failed:', uploadError);
      setError('We could not upload that file. Check your connection and try again.');
      setIsUploading(false);
      return;
    }

    const { error: recordError } = await supabase.from('rfps').insert({
      id: rfpId,
      title: file.name,
      clientName: 'Unknown Client',
      status: 'uploaded',
      fileName: file.name,
      fileSize: file.size,
      fileType,
      storagePath,
      metadata: { keywords: [], sections: 0 },
      userId: user.id,
    });

    if (recordError) {
      console.error('RFP record creation failed:', recordError);
      await supabase.storage.from('rfp-files').remove([storagePath]);
      setError('The file uploaded, but we could not create its workspace record. Please try again.');
      setIsUploading(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      setError('Your session expired after upload. Sign in again to process this file.');
      setIsUploading(false);
      return;
    }

    setUploadStage('extracting');
    const processingResponse = await fetch(`/api/rfps/${rfpId}/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!processingResponse.ok) {
      console.error('RFP extraction failed:', await processingResponse.text());
      router.push('/dashboard');
      router.refresh();
      return;
    }

    setUploadStage('preparing');
    router.push('/dashboard');
    router.refresh();
  }

  const stageLabel = uploadStage === 'uploading' ? 'Uploading…' : uploadStage === 'extracting' ? 'Extracting text…' : 'Preparing document…';

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 lg:px-8">
          <Logo href="/dashboard" size="sm" />
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to workspace
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-xl px-6 py-14 lg:px-8 lg:py-20">
        <h1 className="font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
          Upload a questionnaire
        </h1>
        <p className="mt-3 max-w-[48ch] text-[0.9375rem] leading-7 text-muted-foreground">
          Add the original document to start a response workspace. We extract its
          text and prepare it for retrieval.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 rounded-lg border border-border bg-card p-6 sm:p-8">
          <label
            htmlFor="rfp-file"
            className="flex cursor-pointer flex-col items-center rounded-md border border-dashed border-input px-6 py-12 text-center transition hover:border-ink/40 hover:bg-accent/50"
          >
            <FileUp className="h-6 w-6 text-muted-foreground" />
            <span className="mt-4 font-medium text-foreground">Choose an RFP or questionnaire</span>
            <span className="mt-1.5 text-sm text-muted-foreground">
              PDF, DOCX, XLSX, TXT, or Markdown. 10 MB maximum.
            </span>
            <input id="rfp-file" type="file" accept=".pdf,.docx,.xlsx,.txt,.md" onChange={handleFileChange} className="sr-only" />
          </label>

          {file && (
            <div className="mt-4 flex items-center justify-between rounded-sm border border-border bg-muted px-3 py-2 text-sm">
              <p className="truncate text-muted-foreground">
                <span className="font-medium text-foreground">{file.name}</span>
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFile(null)}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" /> Remove
              </Button>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 rounded-sm border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm leading-6 text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="mt-6 w-full" disabled={isUploading}>
            {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isUploading ? stageLabel : 'Upload RFP'}
          </Button>
        </form>
      </section>
    </main>
  );
}
