import { STATUS, type Status } from '@/lib/status'

export function StatusBadge({ status, className = '' }: { status: Status; className?: string }) {
  const { label, meaning, className: tone } = STATUS[status]
  return (
    <span
      title={meaning}
      className={`inline-flex shrink-0 items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider px-2 py-1 rounded border ${tone} ${className}`}
    >
      {status === 'verified' && (
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1.5 5.2 4 7.5l4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {label}
    </span>
  )
}
