import { cn } from '../tokens.ts';

export type StatusTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

const TONE_CLASSES: Readonly<Record<StatusTone, string>> = {
  neutral: 'text-[var(--color-status-neutral)]',
  info: 'text-[var(--color-status-info)]',
  warning: 'text-[var(--color-status-warning)]',
  danger: 'text-[var(--color-status-danger)]',
  success: 'text-[var(--color-status-success)]',
};

const INVERTED_TONE_CLASSES: Readonly<Record<StatusTone, string>> = {
  neutral: 'text-[var(--color-world-ink-muted)]',
  info: 'text-[var(--color-world-accent)]',
  warning: 'text-amber-300',
  danger: 'text-rose-300',
  success: 'text-emerald-300',
};

export interface StatusIndicatorProps {
  readonly label: string;
  readonly detail?: string;
  readonly tone?: StatusTone;
  readonly inverted?: boolean;
  readonly className?: string;
}

/**
 * Clean unboxed typographic status indicator (zero pill wrappers, zero pulsing dots,
 * always conveys status with explicit text rather than color alone).
 */
export function StatusIndicator({
  label,
  detail,
  tone = 'neutral',
  inverted = false,
  className,
}: StatusIndicatorProps) {
  const toneClass = inverted ? INVERTED_TONE_CLASSES[tone] : TONE_CLASSES[tone];

  return (
    <p className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', className)}>
      <span className={cn('font-semibold', toneClass)}>{label}</span>
      {detail ? (
        <>
          <span
            aria-hidden="true"
            className={inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-stone-400'}
          >
            ·
          </span>
          <span className={inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]'}>
            {detail}
          </span>
        </>
      ) : null}
    </p>
  );
}
