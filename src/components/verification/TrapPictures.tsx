// Pictures for the three traps in the official SGP4 test set (AIAA 2006-6753).
// Every number drawn here is from the official files; see the harness README
// (vendor/skybridge/verification/sgp4/README.md) for the full account.

const AMBER = '#FBBF24'
const GREEN = '#34D399'
const ORANGE = '#FB923C'
const SKY = '#38BDF8'

/** Trap 1: satellite 20413 is listed twice, ~3.5 years apart. */
export function TwinRunsPicture() {
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label="Satellite 20413 appears twice: one run on days 1 to 3, another about 3.5 years later.">
      <g transform="translate(40 100)">
        <circle r="26" fill={SKY} opacity="0.15" />
        <rect x="-16" y="-6" width="10" height="12" rx="2" fill={SKY} />
        <rect x="6" y="-6" width="10" height="12" rx="2" fill={SKY} />
        <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#f0f3f7" />
        <text y="44" textAnchor="middle" fontSize="13" fill="#ffffff" fontWeight="700">20413</text>
      </g>
      <path d="M 70 92 C 110 92 110 52 150 52" fill="none" stroke={GREEN} strokeWidth="3" />
      <path d="M 70 108 C 110 108 110 148 150 148" fill="none" stroke={AMBER} strokeWidth="3" />
      <rect x="150" y="38" width="150" height="28" rx="14" fill={GREEN} opacity="0.9" />
      <text x="225" y="57" textAnchor="middle" fontSize="13" fill="#062018" fontWeight="700">Run 1 · days 1 to 3</text>
      <rect x="150" y="134" width="150" height="28" rx="14" fill={AMBER} opacity="0.9" />
      <text x="225" y="153" textAnchor="middle" fontSize="13" fill="#2a1a00" fontWeight="700">Run 2 · 3.5 years later</text>
    </svg>
  )
}

/** Trap 2: case 23599, 0 to 720 minutes in 20-minute steps; Java differs from 420 minutes on. */
export function LyddanePicture({ documentedAfter = 280.5, firstJavaDifference = 420 }: { documentedAfter?: number; firstJavaDifference?: number }) {
  const end = 720
  const step = 20
  const left = 20
  const width = 280
  const x = (minutes: number) => left + (minutes / end) * width
  const points = Array.from({ length: end / step + 1 }, (_, index) => index * step)
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label={`Case 23599 runs from 0 to ${end} minutes. The known bug starts after ${documentedAfter} minutes; the Java reference differs only from ${firstJavaDifference} minutes on.`}>
      <rect x={x(documentedAfter)} y="40" width={x(end) - x(documentedAfter)} height="100" rx="10" fill={ORANGE} opacity="0.14" />
      <line x1={x(documentedAfter)} x2={x(documentedAfter)} y1="34" y2="146" stroke={ORANGE} strokeWidth="2" strokeDasharray="5 4" />
      <text x={x(documentedAfter) + 6} y="30" fontSize="12" fill={ORANGE} fontWeight="700">bug zone</text>
      <line x1={left} x2={left + width} y1="100" y2="100" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="2" />
      {points.map((minutes) => {
        const differs = minutes >= firstJavaDifference
        return <circle key={minutes} cx={x(minutes)} cy={differs ? 76 : 100} r="4.5" fill={differs ? ORANGE : GREEN} />
      })}
      <text x={left} y="172" fontSize="12" fill="#ffffff" fillOpacity="0.7">0 min</text>
      <text x={x(documentedAfter)} y="172" fontSize="12" fill={ORANGE} textAnchor="middle">{documentedAfter}</text>
      <text x={left + width} y="172" fontSize="12" fill="#ffffff" fillOpacity="0.7" textAnchor="end">{end} min</text>
    </svg>
  )
}

/** Trap 3: the MATLAB file's last line is 2,568 characters long and hides 24 rows. */
export function HiddenLinePicture() {
  const rows = [0, 1, 2, 3, 4, 5]
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label="The MATLAB file looks normal, but its last line runs on for 2,568 characters and hides 24 more rows.">
      <defs>
        <linearGradient id="hidden-line-fade" x1="0" x2="1">
          <stop offset="0" stopColor={AMBER} />
          <stop offset="1" stopColor={AMBER} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M 20 20 H 120 L 140 40 V 180 H 20 Z" fill="#ffffff" fillOpacity="0.92" />
      <path d="M 120 20 V 40 H 140" fill="#cbd5e1" />
      {rows.map((row) => (
        <rect key={row} x="32" y={52 + row * 16} width={row % 2 ? 78 : 92} height="6" rx="3" fill="#94a3b8" />
      ))}
      <rect x="32" y="152" width="280" height="8" rx="4" fill="url(#hidden-line-fade)" />
      {Array.from({ length: 8 }, (_, index) => (
        <line key={index} x1={150 + index * 18} x2={150 + index * 18} y1="148" y2="164" stroke="#2a1a00" strokeOpacity="0.5" strokeWidth="2" />
      ))}
      <text x="230" y="130" textAnchor="middle" fontSize="13" fill={AMBER} fontWeight="700">24 rows, one line</text>
    </svg>
  )
}
