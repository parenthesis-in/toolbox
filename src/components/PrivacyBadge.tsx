/**
 * Trust note shown on every tool page (PRD §7.3, §10).
 * Copy is fixed by the PRD: "Runs entirely in your browser. Works offline after install. No file is uploaded."
 */
export default function PrivacyBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5 sm:px-5'
      }`}
    >
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </span>
      <div className={compact ? 'text-sm leading-6' : 'text-sm leading-6 sm:text-[15px]'}>
        <p className="font-semibold text-emerald-900">Private by design</p>
        <p className="text-emerald-800">
          Runs entirely in your browser. Works offline after install. No file is uploaded.
        </p>
      </div>
    </div>
  );
}
