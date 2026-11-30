import type { ReactNode } from 'react';
import { cn } from '../tokens.ts';
import { Card } from './Card.tsx';

export interface LoadingStateProps {
  readonly label?: string;
  readonly detail?: string;
  readonly inverted?: boolean;
  readonly className?: string;
}

export function LoadingState({
  label = 'Loading',
  detail,
  inverted = false,
  className,
}: LoadingStateProps) {
  return (
    <Card
      surface={inverted ? 'world' : 'default'}
      className={cn('space-y-3', className)}
      role="status"
      aria-live="polite"
    >
      <p
        className={cn(
          'font-display text-sm font-semibold',
          inverted ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
        )}
      >
        {label}
      </p>
      {detail ? (
        <p
          className={cn(
            'text-sm',
            inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
          )}
        >
          {detail}
        </p>
      ) : null}
      <div className="space-y-2 pt-1" aria-hidden="true">
        <div
          className={cn(
            'h-2.5 w-2/3 rounded-[var(--radius-control)]',
            inverted ? 'bg-[var(--color-world-line)]' : 'bg-stone-200',
          )}
        />
        <div
          className={cn(
            'h-2.5 w-1/2 rounded-[var(--radius-control)]',
            inverted ? 'bg-[var(--color-world-line)]' : 'bg-stone-200',
          )}
        />
      </div>
    </Card>
  );
}

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
  readonly inverted?: boolean;
  readonly className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  inverted = false,
  className,
}: EmptyStateProps) {
  return (
    <Card surface={inverted ? 'world' : 'subtle'} className={className}>
      <h3
        className={cn(
          'font-display text-base font-semibold',
          inverted ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          'mt-2 max-w-xl text-sm leading-relaxed',
          inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
        )}
      >
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}

export interface ErrorStateProps {
  readonly code?: string;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function ErrorState({
  code,
  title,
  description,
  action,
  className,
}: ErrorStateProps) {
  return (
    <Card surface="admin" className={className} role="alert">
      {code ? (
        <p className="font-mono text-xs font-medium text-[var(--color-status-danger)]">{code}</p>
      ) : null}
      <h2 className="mt-2 font-display text-xl font-semibold tracking-tight text-[var(--color-ink)]">
        {title}
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}
