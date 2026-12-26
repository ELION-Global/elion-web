import { TWO_ANSWERS_KM, TWO_ANSWERS_STEP } from '@/content/sgp4-findings'

// How far apart two official answers are for satellite 23599, minute by minute. Real data
// from the official files: identical for seven hours, then almost a kilometre apart.

const LEFT = 30
const RIGHT = 870
const ZERO = 210
const KM = 160 // pixels per kilometre

const END = (TWO_ANSWERS_KM.length - 1) * TWO_ANSWERS_STEP
const x = (minutes: number) => LEFT + (minutes / END) * (RIGHT - LEFT)
const y = (km: number) => ZERO - km * KM

export function TwoAnswersChart() {
  const split = TWO_ANSWERS_KM.findIndex((km) => km > 0)
  const largest = Math.max(...TWO_ANSWERS_KM)
  const peak = TWO_ANSWERS_KM.indexOf(largest)
  const apart = TWO_ANSWERS_KM.map((km, index) => ({ km, minutes: index * TWO_ANSWERS_STEP })).slice(split)
  const line = apart.map(({ km, minutes }) => `L ${x(minutes)} ${y(km)}`).join(' ')
  const start = x(split * TWO_ANSWERS_STEP)
  return (
    <svg
      viewBox="0 0 900 262"
      className="h-auto w-full"
      role="img"
      aria-label={`Two official answers for satellite 23599. They are identical for ${(split - 1) * TWO_ANSWERS_STEP} minutes, then up to ${largest.toFixed(2)} kilometres apart.`}
    >
      <path d={`M ${start} ${ZERO} ${line} L ${RIGHT} ${ZERO} Z`} fill="#FB923C" fillOpacity="0.18" />
      <line x1={LEFT} x2={RIGHT} y1={ZERO} y2={ZERO} stroke="#ffffff" strokeOpacity="0.25" strokeWidth="2" />
      <line x1={LEFT} x2={x((split - 1) * TWO_ANSWERS_STEP)} y1={ZERO} y2={ZERO} stroke="#34D399" strokeWidth="6" strokeLinecap="round" />
      <path d={`M ${start} ${y(apart[0].km)} ${line}`} fill="none" stroke="#FB923C" strokeWidth="4" strokeLinejoin="round" />
      {apart.map(({ km, minutes }) => (
        <circle key={minutes} cx={x(minutes)} cy={y(km)} r="6" fill="#FB923C" />
      ))}
      <text x={LEFT} y={ZERO - 22} fontSize="24" fontWeight="700" fill="#34D399">
        Same answer for 7 hours
      </text>
      <text x={x(peak * TWO_ANSWERS_STEP)} y={y(largest) - 20} fontSize="28" fontWeight="700" fill="#FDBA74" textAnchor="middle">
        {`${largest.toFixed(2)} km apart`}
      </text>
      <text x={LEFT} y="250" fontSize="20" fill="#ffffff" fillOpacity="0.7">
        start
      </text>
      <text x={RIGHT} y="250" fontSize="20" fill="#ffffff" fillOpacity="0.7" textAnchor="end">
        12 hours
      </text>
    </svg>
  )
}
