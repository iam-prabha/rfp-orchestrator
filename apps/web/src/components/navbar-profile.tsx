import Link from 'next/link';
import { ChevronDown, Settings, UserRound } from 'lucide-react';
import { SignOutButton } from '@/components/sign-out-button';

type NavbarProfileProps = {
  username: string;
  displayName?: string | null;
  email: string;
};

export function NavbarProfile({ username, displayName, email }: NavbarProfileProps) {
  const name = displayName?.trim() || `@${username}`;
  const initials = (displayName?.trim() || username)
    .split(/\s+|[_-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return <details className="relative">
    <summary aria-label="Account menu" className="flex cursor-pointer list-none items-center gap-3 rounded-md border border-border bg-card px-2.5 py-2 text-left transition hover:bg-accent [&::-webkit-details-marker]:hidden">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-secondary text-xs font-semibold text-foreground">{initials || 'U'}</span>
      <span className="hidden min-w-0 sm:block">
        <span className="block max-w-32 truncate text-sm font-semibold text-foreground">{name}</span>
        <span className="block max-w-32 truncate text-xs text-muted-foreground">@{username}</span>
      </span>
      <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
    </summary>
    <div className="absolute right-0 z-20 mt-2 w-72 rounded-lg border border-border bg-card p-3 shadow-lg">
      <div className="flex items-center gap-3 border-b border-border px-2 pb-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-secondary font-semibold text-foreground">{initials || 'U'}</span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{name}</p>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
        </div>
      </div>
      <div className="pt-2">
        <Link href="/profile" className="flex items-center gap-3 rounded-sm px-2 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent">
          <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Profile settings
        </Link>
        <Link href="/dashboard" className="flex items-center gap-3 rounded-sm px-2 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent">
          <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Workspace
        </Link>
        <div className="mt-1 border-t border-border pt-2 [&_button]:w-full [&_button]:justify-start [&_button]:border-0 [&_button]:px-2 [&_button]:text-foreground [&_button]:hover:bg-accent">
          <SignOutButton />
        </div>
      </div>
    </div>
  </details>;
}
