import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { cn, REZVOK_FOCUS_RING, REZVOK_INTERACTION_TRANSITION } from '../tokens.ts';

export interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly helperText?: string;
  readonly errorText?: string;
  readonly required?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
}

export function FormField({
  id,
  label,
  helperText,
  errorText,
  required = false,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[var(--color-ink)]"
      >
        <span>{label}</span>
        {required ? (
          <span className="ml-1 text-[var(--color-status-danger)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {children}

      {errorText ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[var(--color-status-danger)]">
          {errorText}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-[var(--color-ink-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE_CLASSES =
  'block min-h-11 w-full rounded-[var(--radius-control)] border bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-stone-400 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly hasError?: boolean;
}

export function TextInput({ hasError = false, className, ...rest }: TextInputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE_CLASSES,
        REZVOK_INTERACTION_TRANSITION,
        REZVOK_FOCUS_RING,
        hasError
          ? 'border-[var(--color-status-danger)]'
          : 'border-[var(--color-line-strong)] hover:border-stone-500',
        className,
      )}
      {...rest}
    />
  );
}

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly hasError?: boolean;
}

export function SelectInput({ hasError = false, className, children, ...rest }: SelectInputProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE_CLASSES,
        REZVOK_INTERACTION_TRANSITION,
        REZVOK_FOCUS_RING,
        hasError
          ? 'border-[var(--color-status-danger)]'
          : 'border-[var(--color-line-strong)] hover:border-stone-500',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}
