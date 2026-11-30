import { ArrowLeft, ShieldAlert } from 'lucide-react';
import type { LauncherCopy } from '../i18n.ts';

interface AccountPanelProps {
  readonly copy: LauncherCopy;
  readonly guestDisplayName: string;
  readonly onContinueAsGuest: () => void;
  readonly onBack: () => void;
}

/**
 * Honest Account / Sign In screen. No authentication backend or Google OAuth
 * service is provisioned in R1; never simulates login or stores passwords.
 */
export function AccountPanel({
  copy,
  guestDisplayName,
  onContinueAsGuest,
  onBack,
}: AccountPanelProps) {
  return (
    <section aria-labelledby="account-heading" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div>
          <h1
            id="account-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#f4f6fa] sm:text-3xl"
          >
            {copy.accountTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#9aa6bc]">{copy.accountSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2 text-sm font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1e2636]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{copy.backToMenu}</span>
        </button>
      </div>

      <div className="max-w-2xl border border-white/10 bg-[#121722] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#d4a14c]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f4f6fa]">
              {copy.accountUnavailableHeading}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#c6d1e3]">
              {copy.accountUnavailableDetail}
            </p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#8390a8]">Authentication State</dt>
            <dd className="mt-1 font-medium text-[#e7ecf4]">Not signed in (Guest session)</dd>
          </div>
          <div>
            <dt className="text-xs text-[#8390a8]">Local Guest Label</dt>
            <dd className="mt-1 font-medium text-[#e7ecf4]">{guestDisplayName}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#8390a8]">Google Sign-In</dt>
            <dd className="mt-1 text-[#b4c0d4]">Unavailable until backend OAuth is configured</dd>
          </div>
          <div>
            <dt className="text-xs text-[#8390a8]">Checkout Requirement</dt>
            <dd className="mt-1 text-[#b4c0d4]">Login required before checkout in future release</dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="inline-flex min-h-11 items-center justify-center border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#31a368]"
          >
            {copy.continueAsGuest}
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex min-h-11 cursor-not-allowed items-center justify-center border border-white/10 bg-[#0e131c] px-5 py-2.5 text-sm font-medium text-[#6f7b92]"
          >
            Sign in with Google (Not Configured)
          </button>
        </div>
      </div>
    </section>
  );
}
