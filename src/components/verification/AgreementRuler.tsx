// "Matching is not the same as accurate", drawn to scale on a logarithmic ruler.
// Agreement figure comes from the harness output; the ~1 km accuracy figure is the
// typical SGP4 error at epoch (AIAA 2006-6753; Skyfield documentation).

const MIN_EXP = -8 // 0.01 mm, in km
const MAX_EXP = 1 // 10 km
const LEFT = 40
const RIGHT = 920
const AXIS_Y = 130

const TICKS: Record<number, string> = {
  [-8]: '0.01 mm',
  [-7]: '0.1 mm',
  [-6]: '1 mm',
  [-5]: '1 cm',
  [-4]: '10 cm',
  [-3]: '1 m',
  [-2]: '10 m',
  [-1]: '100 m',
  [0]: '1 km',
  [1]: '10 km',
}

const x = (km: number) => LEFT + ((Math.log10(km) - MIN_EXP) / (MAX_EXP - MIN_EXP)) * (RIGHT - LEFT)

export function AgreementRuler({ agreementKm, toleranceKm }: { agreementKm: number; toleranceKm: number }) {
  const accuracyKm = 1
  const orders = Math.round(Math.log10(accuracyKm / agreementKm))
  const agreementMm = (agreementKm * 1e6).toFixed(2)
  return (
    <svg
      viewBox="0 0 960 250"
      className="h-auto w-full"
      role="img"
      aria-label={`Log-scale ruler. Our build matches the official versions to within ${agreementMm} millimetres. A real SGP4 prediction is typically about 1 kilometre from the satellite. That is about ${orders} powers of ten apart.`}
    >
      <line x1={LEFT} x2={RIGHT} y1={AXIS_Y} y2={AXIS_Y} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="2" />
      {Object.entries(TICKS).map(([exponent, label]) => {
        const tickX = x(10 ** Number(exponent))
        return (
          <g key={exponent}>
            <line x1={tickX} x2={tickX} y1={AXIS_Y - 6} y2={AXIS_Y + 6} stroke="#ffffff" strokeOpacity="0.5" />
            <text x={tickX} y={AXIS_Y + 26} textAnchor="middle" fontSize="15" fill="#ffffff" fillOpacity="0.6">
              {label}
            </text>
          </g>
        )
      })}

      {/* The gap between the two */}
      <path d={`M ${x(agreementKm)} ${AXIS_Y + 50} H ${x(accuracyKm)}`} stroke="#FBBF24" strokeWidth="2" strokeDasharray="6 5" />
      <text x={(x(agreementKm) + x(accuracyKm)) / 2} y={AXIS_Y + 76} textAnchor="middle" fontSize="17" fill="#FBBF24" fontWeight="700">
        {`≈ ${orders} powers of ten apart`}
      </text>

      {/* Tolerance */}
      <line x1={x(toleranceKm)} x2={x(toleranceKm)} y1={AXIS_Y - 20} y2={AXIS_Y + 20} stroke="#ffffff" strokeOpacity="0.6" strokeDasharray="3 3" />

      {/* Agreement */}
      <circle cx={x(agreementKm)} cy={AXIS_Y} r="11" fill="#34D399" />
      <text x={x(agreementKm)} y={AXIS_Y - 64} fontSize="19" fill="#ffffff" fontWeight="700">Our build vs the official code</text>
      <text x={x(agreementKm)} y={AXIS_Y - 40} fontSize="16" fill="#34D399">{`${agreementMm} mm · about a hair's width`}</text>
      <line x1={x(agreementKm)} x2={x(agreementKm)} y1={AXIS_Y - 34} y2={AXIS_Y - 12} stroke="#34D399" strokeWidth="2" />

      {/* Real-world accuracy */}
      <circle cx={x(accuracyKm)} cy={AXIS_Y} r="11" fill="#FB923C" />
      <text x={x(accuracyKm)} y={AXIS_Y - 64} fontSize="19" fill="#ffffff" fontWeight="700" textAnchor="end">The real satellite</text>
      <text x={x(accuracyKm)} y={AXIS_Y - 40} fontSize="16" fill="#FB923C" textAnchor="end">about 1 km away</text>
      <line x1={x(accuracyKm)} x2={x(accuracyKm)} y1={AXIS_Y - 34} y2={AXIS_Y - 12} stroke="#FB923C" strokeWidth="2" />
    </svg>
  )
}
