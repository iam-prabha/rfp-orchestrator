import { Logo } from '@/components/logo';

export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-background" aria-busy="true">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 lg:px-8">
          <Logo href="/dashboard" size="sm" />
          <div className="skeleton h-9 w-9 rounded-md sm:w-32" />
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="skeleton h-9 w-72 max-w-full" />
            <div className="skeleton mt-3 h-4 w-96 max-w-full" />
          </div>
          <div className="skeleton h-10 w-28 rounded-md" />
        </div>

        <div className="mt-10 rounded-lg border border-border bg-card p-6">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton mt-2 h-3 w-72 max-w-full" />
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="skeleton h-10 flex-1 rounded-md" />
            <div className="skeleton h-10 w-40 rounded-md" />
            <div className="skeleton h-10 w-20 rounded-md" />
          </div>
        </div>

        <div className="mt-14 border-b border-border pb-3">
          <div className="skeleton h-4 w-24" />
        </div>
        <ul className="divide-y divide-border">
          {Array.from({ length: 3 }).map((_, index) => (
            <li key={index} className="py-5">
              <div className="skeleton h-4 w-1/2 max-w-sm" />
              <div className="skeleton mt-2 h-3 w-40" />
            </li>
          ))}
        </ul>
      </section>
      <span className="sr-only">Loading your workspace…</span>
    </main>
  );
}
