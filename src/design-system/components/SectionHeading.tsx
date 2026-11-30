import { cn } from '../tokens.ts';

export interface SectionHeadingProps {
  readonly id?: string;
  readonly as?: 'h1' | 'h2' | 'h3';
  readonly eyebrow?: string;
  readonly title: string;
  readonly description?: string;
  readonly inverted?: boolean;
  readonly className?: string;
}

export function SectionHeading({
  id,
  as = 'h2',
  eyebrow,
  title,
  description,
  inverted = false,
  className,
}: SectionHeadingProps) {
  const HeadingTag = as;

  const titleSizeClass =
    as === 'h1'
      ? 'text-[clamp(2rem,3.4vw,3rem)] leading-[1.1]'
      : as === 'h2'
        ? 'text-2xl sm:text-3xl leading-tight'
        : 'text-xl leading-snug';

  return (
    <div className={cn('max-w-2xl', className)}>
      {eyebrow ? (
        <p
          className={cn(
            'text-xs font-medium',
            inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
          )}
        >
          {eyebrow}
        </p>
      ) : null}

      <HeadingTag
        id={id}
        className={cn(
          'font-display font-semibold tracking-tight [text-wrap:balance]',
          eyebrow ? 'mt-2' : undefined,
          titleSizeClass,
          inverted ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
        )}
      >
        {title}
      </HeadingTag>

      {description ? (
        <p
          className={cn(
            'mt-3 text-sm leading-relaxed sm:text-base',
            inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
