import { useState } from 'react';
import { cn } from '@/design-system/tokens.ts';

export interface ArchitecturalImageProps {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly priority?: boolean;
  readonly aspectClassName?: string;
  readonly className?: string;
  readonly fallbackLabel: string;
}

export function ArchitecturalImage({
  src,
  alt,
  width,
  height,
  priority = false,
  aspectClassName = 'aspect-video',
  className = '',
  fallbackLabel,
}: ArchitecturalImageProps) {
  const [hasFailed, setHasFailed] = useState(false);

  if (hasFailed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex items-center justify-center border border-[var(--color-line)] bg-stone-100 p-6 text-center',
          aspectClassName,
          className,
        )}
      >
        <div className="space-y-1.5">
          <p className="font-display text-sm font-semibold tracking-tight text-[var(--color-ink)]">
            {fallbackLabel}
          </p>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Architectural preview unavailable
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden bg-stone-200', aspectClassName, className)}>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onError={() => setHasFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
