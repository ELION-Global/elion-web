/** A crew helmet: dashed and see-through while the seat is open, solid once someone holds it. */
export function Helmet({ color, open, className = 'h-16 w-16 sm:h-20 sm:w-20' }: { color: string; open: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`${className} transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-4deg]`} aria-hidden="true">
      <circle cx="24" cy="22" r="17" fill={open ? 'rgba(255,255,255,0.08)' : '#f0f3f7'} stroke={color} strokeWidth="2.5" strokeDasharray={open ? '5 4' : undefined} />
      <rect x="13" y="15" width="22" height="14" rx="7" fill={open ? 'rgba(11,19,32,0.5)' : '#0B1320'} stroke={color} strokeOpacity="0.6" />
      <rect x="16" y="18" width="8" height="3.5" rx="1.75" fill={color} opacity="0.85" />
      <path d="M11 38h26v5H11z" fill={color} opacity={open ? 0.6 : 1} />
    </svg>
  )
}
