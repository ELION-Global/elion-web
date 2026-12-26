// Pictures for the five traps in the official SGP4 test set (AIAA 2006-6753).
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

/** Trap 2: the files follow two modes, and at satellite 23599 the answers part. */
export function TwoModesPicture() {
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label="Two official answers for satellite 23599 run together, then split 0.96 kilometres apart.">
      <path d="M 20 100 H 170" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M 170 100 C 200 100 200 56 230 56 H 300" fill="none" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
      <path d="M 170 100 C 200 100 200 144 230 144 H 300" fill="none" stroke={SKY} strokeWidth="4" strokeLinecap="round" />
      <circle cx="170" cy="100" r="7" fill="#ffffff" />
      <path d="M 286 68 V 132 M 280 74 L 286 66 L 292 74 M 280 126 L 286 134 L 292 126" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" />
      <text x="276" y="105" textAnchor="end" fontSize="15" fill="#ffffff" fontWeight="700">0.96 km</text>
      <text x="300" y="42" textAnchor="end" fontSize="13" fill={ORANGE} fontWeight="700">Fortran, MATLAB</text>
      <text x="300" y="168" textAnchor="end" fontSize="13" fill={SKY} fontWeight="700">Java</text>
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

/** Trap 4: satellite 33334's only row is satellite 33333's last row. */
export function StaleRowPicture() {
  const row = (y: number, width: number, fill: string, key?: string) => <rect key={key} x="104" y={y} width={width} height="8" rx="4" fill={fill} />
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label="The only row printed for satellite 33334 is a copy of the last row of satellite 33333.">
      <text x="24" y="46" fontSize="14" fill="#ffffff" fontWeight="700">33333</text>
      {[32, 50, 68].map((y) => row(y, 150, 'rgba(255,255,255,0.35)', String(y)))}
      {row(86, 150, AMBER)}
      <path d="M 262 90 C 300 90 300 152 262 152 M 270 145 L 261 152 L 270 159" fill="none" stroke={AMBER} strokeWidth="2.5" strokeDasharray="5 4" />
      <text x="24" y="157" fontSize="14" fill="#ffffff" fontWeight="700">33334</text>
      {row(148, 150, AMBER)}
      <text x="179" y="180" textAnchor="middle" fontSize="13" fill={AMBER} fontWeight="700">same row, copied</text>
    </svg>
  )
}

/** Trap 5: four of the 33 element sets are malformed. */
export function MalformedPicture() {
  const broken = new Set([6, 29, 30, 31]) // 11801, 33333, 33334 and 33335, in file order
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label="Four of the 33 official element sets are malformed.">
      {Array.from({ length: 33 }, (_, index) => {
        const x = 38 + (index % 11) * 24.4
        const y = 58 + Math.floor(index / 11) * 34
        return broken.has(index) ? (
          <path key={index} d={`M ${x - 7} ${y - 7} L ${x + 7} ${y + 7} M ${x + 7} ${y - 7} L ${x - 7} ${y + 7}`} stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
        ) : (
          <circle key={index} cx={x} cy={y} r="7" fill={GREEN} opacity="0.85" />
        )
      })}
      <text x="160" y="170" textAnchor="middle" fontSize="13" fill={ORANGE} fontWeight="700">4 of 33 rejected by a strict parser</text>
    </svg>
  )
}
