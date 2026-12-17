import { Logo } from '@/components/logo';

export default function ProfileLoading() {
  return (
    <main className="min-h-screen bg-background" aria-busy="true">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-3 lg:px-8">
          <Logo href="/dashboard" size="sm" />
          <div className="skeleton h-4 w-32" />
        </div>
      </header>

      <section className="mx-auto max-w-2xl px-6 py-14 lg:px-8 lg:py-20">
        <div className="skeleton h-9 w-48" />
        <div className="skeleton mt-4 h-4 w-96 max-w-full" />
        <div className="mt-10 rounded-lg border border-border bg-card p-6 sm:p-8">
          <div className="skeleton h-4 w-32" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className={index === 2 ? 'sm:col-span-2' : undefined}>
                <div className="skeleton h-3.5 w-24" />
                <div className="skeleton mt-2 h-11 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <span className="sr-only">Loading your profile…</span>
    </main>
  );
}
