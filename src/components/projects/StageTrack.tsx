import { STATUS, type Status } from '@/lib/status'

// Where a project stands, as a path from idea to running. Shown on every project so
// a concept is never mistaken for something built.
const STEPS: { status: Status; label: string }[] = [
  { status: 'concept', label: 'Idea' },
  { status: 'study', label: 'Study' },
  { status: 'prototype', label: 'Prototype' },
  { status: 'built', label: 'Built' },
  { status: 'operational', label: 'Running' },
]

function stepIndex(status: Status) {
  if (status === 'verified') return STEPS.findIndex((step) => step.status === 'built')
  return STEPS.findIndex((step) => step.status === status)
}

export function StageTrack({ status, className = '' }: { status: Status; className?: string }) {
  const current = stepIndex(status)
  const running = status === 'operational'
  const colour = running ? '#38BDF8' : '#9CC9FF'
  return (
    <div className={`w-full max-w-md ${className}`}>
      <p className="sr-only">
        Stage: {STEPS[current].label}. {STATUS[status].meaning}
      </p>
      <ol aria-hidden="true" className="relative grid grid-cols-5" title={STATUS[status].meaning}>
        <span className="absolute left-[10%] right-[10%] top-[9px] h-0.5 bg-white/15" />
        <span className="absolute left-[10%] top-[9px] h-0.5" style={{ width: `${current * 20}%`, background: colour }} />
        {STEPS.map((step, index) => {
          const reached = index <= current
          const here = index === current
          return (
            <li key={step.status} className="relative flex flex-col items-center">
              <span className="relative flex h-5 w-5 items-center justify-center">
                {here && <span className="absolute inset-0 rounded-full motion-safe:animate-ping" style={{ background: colour, opacity: 0.45 }} />}
                <span
                  className={`relative rounded-full ${here ? 'h-5 w-5' : 'h-3 w-3'}`}
                  style={reached ? { background: colour } : { border: '2px solid rgba(255,255,255,0.25)', background: '#0b1a3a' }}
                />
              </span>
              <span className={`mt-2 text-sm ${here ? 'font-bold text-white' : 'text-white/40'}`}>{step.label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
