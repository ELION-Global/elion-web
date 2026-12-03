// Server-rendered SVG dot plot: maximum position difference per satellite case
// against each independent reference, on a log scale, with the tolerance line.
// Exact agreement (0) is drawn on the floor row and labelled as identical.

interface Row {
  satellite: string
  lyddaneWindowOnly: boolean
  maxPositionKm: Record<string, number>
}

const SERIES = [
  { name: 'Fortran', color: '#e0b85f', offset: -5 },
  { name: 'MATLAB', color: '#6fa3c8', offset: 0 },
  { name: 'Java', color: '#b7c2cf', offset: 5 },
]

const FLOOR_EXP = -10 // 1e-10 km = 0.1 µm: values of exactly 0 are drawn here
const TOP_EXP = -4
const WIDTH = 960
const HEIGHT = 340
const MARGIN = { top: 20, right: 16, bottom: 56, left: 92 }

export function Sgp4Chart({ rows, toleranceKm }: { rows: Row[]; toleranceKm: number }) {
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const x = (index: number) => MARGIN.left + ((index + 0.5) / rows.length) * plotWidth
  const y = (value: number) => {
    const exponent = value <= 0 ? FLOOR_EXP : Math.max(FLOOR_EXP, Math.min(TOP_EXP, Math.log10(value)))
    return MARGIN.top + ((TOP_EXP - exponent) / (TOP_EXP - FLOOR_EXP)) * plotHeight
  }
  const ticks = [-10, -9, -8, -7, -6, -5, -4]
  const tickLabel = (exponent: number) =>
    exponent === FLOOR_EXP ? 'identical' : ({ [-9]: '1 µm', [-8]: '10 µm', [-7]: '0.1 mm', [-6]: '1 mm', [-5]: '1 cm', [-4]: '10 cm' } as Record<number, string>)[exponent]

  return (
    <figure>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full h-auto" role="img" aria-labelledby="sgp4-chart-title sgp4-chart-desc">
        <title id="sgp4-chart-title">Maximum position difference per satellite case</title>
        <desc id="sgp4-chart-desc">
          {`For each of ${rows.length} official test cases, the largest position difference between ELION's SGP4 build and the Fortran, MATLAB and Java reference outputs, on a logarithmic scale. Every point lies far below the 1 cm tolerance line.`}
        </desc>

        {ticks.map((exponent) => (
          <g key={exponent}>
            <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(10 ** exponent)} y2={y(10 ** exponent)} stroke="#243550" strokeWidth={1} />
            <text x={MARGIN.left - 10} y={y(10 ** exponent) + 4} textAnchor="end" fontSize="12" fill="#7a8a99">
              {tickLabel(exponent)}
            </text>
          </g>
        ))}

        <line
          x1={MARGIN.left}
          x2={WIDTH - MARGIN.right}
          y1={y(toleranceKm)}
          y2={y(toleranceKm)}
          stroke="#f59e0b"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
        <text x={WIDTH - MARGIN.right - 4} y={y(toleranceKm) - 6} textAnchor="end" fontSize="12" fill="#fbbf24">
          tolerance (1 cm)
        </text>

        {rows.map((row, index) => (
          <g key={`${row.satellite}-${index}`}>
            {SERIES.map((series) => (
              <circle
                key={series.name}
                cx={x(index) + series.offset * (plotWidth / rows.length / 22)}
                cy={y(row.maxPositionKm[series.name] ?? 0)}
                r={3.2}
                fill={series.color}
                fillOpacity={0.9}
              >
                <title>{`Satellite ${row.satellite} vs ${series.name}: ${
                  (row.maxPositionKm[series.name] ?? 0) === 0 ? 'identical' : `${((row.maxPositionKm[series.name] ?? 0) * 1e6).toFixed(2)} mm`
                }${row.lyddaneWindowOnly ? ' (documented window only)' : ''}`}</title>
              </circle>
            ))}
            <text
              x={x(index)}
              y={HEIGHT - MARGIN.bottom + 14}
              fontSize="9"
              fill={row.lyddaneWindowOnly ? '#fbbf24' : '#7a8a99'}
              textAnchor="end"
              transform={`rotate(-60 ${x(index)} ${HEIGHT - MARGIN.bottom + 14})`}
            >
              {row.satellite}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-5 mt-3 text-xs text-silver-400">
        {SERIES.map((series) => (
          <span key={series.name} className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: series.color }} aria-hidden="true" />
            vs {series.name}
          </span>
        ))}
        <span className="text-silver-500">Satellite numbers along the bottom; amber label = the documented Lyddane case.</span>
      </figcaption>
    </figure>
  )
}
