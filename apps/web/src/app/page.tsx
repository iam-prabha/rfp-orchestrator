import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createServerClient } from '@/lib/supabase';
import { Logo } from '@/components/logo';

export const dynamic = 'force-dynamic';

const steps = [
  {
    number: '01',
    title: 'Upload the questionnaire',
    description:
      'PDF, Word, or spreadsheet. We extract the questions and keep the original section order.',
  },
  {
    number: '02',
    title: 'Match it to approved material',
    description:
      'Each question is matched against your approved documents, not the open web.',
  },
  {
    number: '03',
    title: 'Draft with a citation',
    description:
      'Every draft points back to the passage it came from, so a reviewer can check it in one click.',
  },
  {
    number: '04',
    title: 'Review what is uncertain',
    description:
      'Confident answers are ready to approve. The rest are flagged and routed to a person.',
  },
];

const outcomes = [
  {
    title: 'Days become an afternoon',
    description:
      'Repetitive research and first-draft writing collapse into a single review pass.',
  },
  {
    title: 'Specialists stay on the hard questions',
    description:
      'Engineers and security leads are only pulled in where their judgement is needed.',
  },
  {
    title: 'Every claim has a source',
    description:
      'Reviewers follow a link from each answer back to the passage it was drawn from.',
  },
  {
    title: 'Nothing ships unapproved',
    description:
      'Drafts are drafts. A person signs off on every response before it leaves the workspace.',
  },
];

export default async function HomePage() {
  const {
    data: { user },
  } = await createServerClient().auth.getUser();
  if (user) redirect('/dashboard');

  return (
    <main className="min-h-screen bg-paper text-ink">
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 lg:px-8"
        aria-label="Main navigation"
      >
        <Logo href="/" size="md" showBadge={false} />
        <div className="flex items-center gap-5">
          <Link
            href="/login"
            className="hidden text-sm font-medium text-muted-foreground transition hover:text-ink sm:block"
          >
            Sign in
          </Link>
          <Button asChild size="sm">
            <Link href="/signup">Join early access</Link>
          </Button>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-12 lg:px-8 lg:pb-28 lg:pt-20">
        <div className="grid items-start gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <div>
            <h1 className="max-w-[15ch] font-display text-[2.75rem] font-normal leading-[1.03] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.25rem]">
              Answer enterprise RFPs with evidence.
            </h1>
            <p className="mt-7 max-w-[52ch] text-[1.0625rem] leading-8 text-muted-foreground">
              Upload the questionnaire. RFP Orchestrator finds the approved answer
              for each question, drafts it with a citation back to the source, and
              puts only the uncertain ones in front of your team.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg">
                <Link href="/signup">
                  Join early access <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href="#workflow">See the workflow</a>
              </Button>
            </div>
            <p className="mt-8 max-w-[46ch] text-sm leading-6 text-muted-foreground">
              Built for proposal managers, sales engineers, and security teams who
              answer the same questions every quarter.
            </p>
          </div>

          {/* The memorable element: a page of the actual artifact. */}
          <figure className="relative">
            <div className="border border-rule bg-card px-6 py-7 sm:px-8 sm:py-9">
              <div className="flex items-center justify-between border-b border-rule pb-3">
                <p className="text-xs font-medium tabular-nums text-muted-foreground">
                  Question 14 of 62
                </p>
                <span className="border border-attention/40 px-2 py-0.5 text-[0.6875rem] font-medium text-attention">
                  Needs review
                </span>
              </div>

              <p className="mt-5 font-display text-xl leading-snug text-ink">
                Do you encrypt customer data at rest and in transit?
              </p>

              <p className="prose-answer mt-4 text-foreground">
                Yes. All customer data is encrypted at rest with AES-256 and in
                transit with TLS 1.3. Keys are managed in AWS KMS with automatic
                annual rotation, and access is limited to the platform
                engineering group.
              </p>

              <div className="mt-6 border-t border-rule pt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Source
                </p>
                <p className="mt-1 text-sm text-foreground">
                  Security Overview, section 4.2 — Encryption
                </p>
              </div>
            </div>
            <figcaption className="sr-only">
              An example questionnaire question with a drafted answer and the
              source passage it was drawn from.
            </figcaption>
          </figure>
        </div>
      </section>

      <section
        className="border-y border-rule bg-card"
        aria-labelledby="outcomes-heading"
      >
        <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-20">
          <h2
            id="outcomes-heading"
            className="max-w-[24ch] font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl"
          >
            What actually changes
          </h2>
          <dl className="mt-12 grid gap-x-14 gap-y-10 sm:grid-cols-2">
            {outcomes.map((outcome) => (
              <div key={outcome.title} className="border-t border-rule pt-5">
                <dt className="text-[0.9375rem] font-semibold text-ink">
                  {outcome.title}
                </dt>
                <dd className="mt-2 max-w-[46ch] text-[0.9375rem] leading-7 text-muted-foreground">
                  {outcome.description}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section
        id="workflow"
        className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24"
        aria-labelledby="workflow-heading"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h2
            id="workflow-heading"
            className="max-w-[26ch] font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl"
          >
            From blank questionnaire to reviewed response
          </h2>
          <p className="max-w-[40ch] text-[0.9375rem] leading-7 text-muted-foreground">
            One workflow, in order, for the people who prepare, validate, and
            approve customer responses.
          </p>
        </div>

        <ol className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.number} className="border-t border-ink/15 pt-5">
              <p className="font-display text-2xl tabular-nums text-muted-foreground">
                {step.number}
              </p>
              <h3 className="mt-4 text-[0.9375rem] font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 max-w-[34ch] text-sm leading-6 text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-16 lg:flex-row lg:items-center lg:px-8 lg:py-20">
          <div>
            <h2 className="max-w-[28ch] font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Give every response the right level of attention
            </h2>
            <p className="mt-4 max-w-[48ch] leading-7 text-paper/70">
              Proposal managers, sales engineers, security teams, and compliance
              reviewers working from the same source of truth.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="shrink-0 bg-paper text-ink hover:bg-paper/90"
          >
            <Link href="/signup">
              Join early access <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-rule bg-paper py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 sm:flex-row lg:px-8">
          <Logo href="/" size="sm" showBadge={false} />
          <p className="text-xs text-muted-foreground">
            Thoughtful, cited answers for enterprise questionnaires. ©{' '}
            {new Date().getFullYear()} RFP Orchestrator.
          </p>
        </div>
      </footer>
    </main>
  );
}
