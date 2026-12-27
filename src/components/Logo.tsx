import Link from 'next/link';

export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tb-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#tb-logo-grad)" />
      <path
        d="M15 16v-2.4A2.6 2.6 0 0 1 17.6 11h4.8a2.6 2.6 0 0 1 2.6 2.6V16"
        stroke="#ffffff"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="9" y="16" width="22" height="14" rx="3" fill="#ffffff" />
      <rect x="9" y="20.6" width="22" height="2.6" fill="#c7d2fe" />
      <rect x="17" y="19.4" width="6" height="5.2" rx="1.4" fill="#4338ca" />
    </svg>
  );
}

export default function Logo({
  tone = 'light',
  className,
  href = '/',
  ariaLabel = 'Toolbox — home',
}: {
  tone?: 'light' | 'dark';
  className?: string;
  href?: string;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-2.5 rounded-lg ${className ?? ''}`}
    >
      <LogoMark className="h-8 w-8" />
      <span className={`text-lg font-extrabold tracking-tight ${tone === 'dark' ? 'text-white' : 'text-slate-900'}`}>
        Tool<span className="text-brand-600">box</span>
      </span>
    </Link>
  );
}
