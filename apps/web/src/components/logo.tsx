import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark' | 'auto';
  showBadge?: boolean;
  badgeText?: string;
  href?: string;
}

export function Logo({
  className = '',
  size = 'md',
  variant = 'auto',
  showBadge = false,
  badgeText = 'AI',
  href,
}: LogoProps) {
  const iconSizes = {
    sm: 'h-6 w-6',
    md: 'h-7 w-7',
    lg: 'h-9 w-9',
  };

  const textSizes = {
    sm: 'text-[0.9375rem]',
    md: 'text-base',
    lg: 'text-xl',
  };

  const badgeSizes = {
    sm: 'text-[9px] px-1 py-0',
    md: 'text-[10px] px-1.5 py-0',
    lg: 'text-[11px] px-1.5 py-0.5',
  };

  const isDark = variant === 'dark';

  const content = (
    <div className={`group inline-flex select-none items-center gap-2.5 ${className}`}>
      {/* A stamped initial: the mark of an approved document. */}
      <div
        className={`flex items-center justify-center rounded-[0.1875rem] transition-colors ${iconSizes[size]} ${
          isDark ? 'bg-paper text-ink' : 'bg-ink text-paper'
        }`}
      >
        <span className="font-display text-[0.9375rem] font-medium leading-none">
          R
        </span>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-semibold tracking-tight ${
            isDark ? 'text-paper' : 'text-ink'
          } ${textSizes[size]}`}
        >
          RFP Orchestrator
        </span>

        {showBadge && (
          <span
            className={`rounded-sm border font-medium ${
              isDark
                ? 'border-paper/30 text-paper/70'
                : 'border-border text-muted-foreground'
            } ${badgeSizes[size]}`}
          >
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {content}
      </Link>
    );
  }

  return content;
}
