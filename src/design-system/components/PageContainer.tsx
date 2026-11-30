import type { ReactNode } from 'react';
import { cn, REZVOK_SPACING } from '../tokens.ts';

export interface PageContainerProps {
  readonly size?: 'default' | 'narrow';
  readonly className?: string;
  readonly children: ReactNode;
}

export function PageContainer({
  size = 'default',
  className,
  children,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full',
        size === 'narrow' ? REZVOK_SPACING.containerNarrow : REZVOK_SPACING.containerMax,
        REZVOK_SPACING.containerPaddingX,
        className,
      )}
    >
      {children}
    </div>
  );
}
