import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../tokens.ts';

export type CardSurface = 'default' | 'subtle' | 'elevated' | 'world' | 'business' | 'admin';

const SURFACE_CLASSES: Readonly<Record<CardSurface, string>> = {
  default: 'border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)]',
  subtle:
    'border border-[var(--color-line)] bg-[var(--color-surface-subtle)] text-[var(--color-ink)]',
  elevated:
    'border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-card)]',
  world:
    'border border-[var(--color-world-line)] bg-[var(--color-world-surface)] text-[var(--color-world-ink)]',
  business:
    'border border-[var(--color-business-line)] bg-[var(--color-business-surface)] text-[var(--color-ink)]',
  admin:
    'border border-[var(--color-admin-line)] bg-[var(--color-admin-surface)] text-[var(--color-ink)]',
};

export interface CardProps extends HTMLAttributes<HTMLElement> {
  readonly as?: 'div' | 'section' | 'article';
  readonly surface?: CardSurface;
  readonly padded?: boolean;
  readonly children: ReactNode;
}

export function Card({
  as = 'div',
  surface = 'default',
  padded = true,
  className,
  children,
  ...rest
}: CardProps) {
  const Component = as;
  return (
    <Component
      className={cn(
        'rounded-[var(--radius-card)]',
        SURFACE_CLASSES[surface],
        padded && 'p-6 sm:p-8',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
