import Image from 'next/image'
import type { CSSProperties } from 'react'
import { asset } from '@/lib/constants'
import type { MeasuredResult, ProductBrand } from '@/content/projects'

export function brandStyle(brand: ProductBrand): CSSProperties {
  return { '--accent': brand.accent, '--signal': brand.signal } as CSSProperties
}

/** The product's own mark inside a slowly turning instrument ring. */
export function ProductMark({ brand, size = 80 }: { brand: ProductBrand; size?: number }) {
  return (
    <div className="relative shrink-0" style={{ ...brandStyle(brand), width: size, height: size }}>
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full opacity-40 blur-2xl"
        style={{ background: 'var(--accent)' }}
      />
      {size >= 48 && (
        <>
          <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute -inset-3 motion-safe:animate-orbit-slow">
            <circle cx="50" cy="50" r="47" fill="none" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 6" />
            <circle cx="50" cy="3" r="2.2" fill="var(--signal)" />
          </svg>
          <span
            aria-hidden="true"
            className="absolute inset-[30%] rounded-xl border motion-safe:animate-lock-on"
            style={{ borderColor: 'var(--signal)' }}
          />
        </>
      )}
      <Image src={asset(brand.mark)} alt={brand.markAlt} fill sizes={`${size}px`} priority className="relative" />
    </div>
  )
}

/** One dot per site: a count drawn out of a total, so the ratio is seen, not just read. */
export function ResultMatrix({ result }: { result: MeasuredResult }) {
  if (result.count === undefined || result.total === undefined) return null
  const counted = result.count
  const quietFill = result.tone === 'clear'
  return (
    <div aria-hidden="true" className="mt-4 flex max-w-xs flex-wrap gap-1.5">
      {Array.from({ length: result.total }, (_, index) => {
        const isCounted = index < counted
        const filled = isCounted || quietFill
        return (
          <span
            key={index}
            className="h-2.5 w-2.5 rounded-sm motion-safe:opacity-0 motion-safe:animate-fade-in"
            style={{
              animationDelay: `${index * 18}ms`,
              background: isCounted ? 'var(--signal)' : quietFill ? 'var(--accent)' : 'transparent',
              border: filled ? 'none' : '1px solid rgb(122 138 153 / 0.6)',
            }}
          />
        )
      })}
    </div>
  )
}

function FlowConnector() {
  return (
    <div aria-hidden="true" className="relative flex items-center justify-center py-1 lg:w-16 lg:py-0">
      <span
        className="block h-10 w-0.5 lg:hidden motion-safe:animate-flow-y"
        style={{ backgroundImage: 'linear-gradient(180deg, var(--accent) 50%, transparent 0)', backgroundSize: '2px 10px' }}
      />
      <span
        className="hidden h-0.5 w-full lg:block motion-safe:animate-flow-x"
        style={{ backgroundImage: 'linear-gradient(90deg, var(--accent) 50%, transparent 0)', backgroundSize: '10px 2px' }}
      />
      <span
        className="absolute right-0 hidden h-0 w-0 border-y-[5px] border-l-[7px] border-y-transparent lg:block"
        style={{ borderLeftColor: 'var(--accent)' }}
      />
    </div>
  )
}

function Stage({ label, items, marker }: { label: string; items: string[]; marker: 'accent' | 'signal' }) {
  return (
    <div className="flex-1 rounded-lg border border-space-600 bg-space-900/70 p-5">
      <p className="mb-3 font-mono text-2xs uppercase tracking-widest" style={{ color: `var(--${marker})` }}>
        {label}
      </p>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-relaxed text-silver-300">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: `var(--${marker})` }} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Inputs → method → outputs, drawn as one instrument chain. */
export function MeasurementPipeline({
  productName,
  brand,
  dataSources,
  method,
  outputs,
}: {
  productName: string
  brand: ProductBrand
  dataSources: string[]
  method: string[]
  outputs: string[]
}) {
  return (
    <section aria-labelledby="pipeline-heading" className="mb-16" style={brandStyle(brand)}>
      <p className="text-2xs font-mono uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
        Measurement chain
      </p>
      <h2 id="pipeline-heading" className="mb-6 text-2xl sm:text-3xl font-bold text-silver-100">
        From satellite pass to measured hectares
      </h2>
      <div className="flex flex-col lg:flex-row lg:items-stretch">
        <Stage label="Satellites and data" items={dataSources} marker="accent" />
        <FlowConnector />
        <div className="flex-1 rounded-lg border p-5" style={{ borderColor: 'var(--accent)', background: 'rgba(56, 189, 248, 0.05)' }}>
          <div className="mb-3 flex items-center gap-3">
            <ProductMark brand={brand} size={28} />
            <p className="font-mono text-2xs uppercase tracking-widest text-silver-200">{productName} processing</p>
          </div>
          <ol className="space-y-2.5">
            {method.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-silver-300">
                <span className="font-mono shrink-0" style={{ color: 'var(--accent)' }}>{String(index + 1).padStart(2, '0')}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <FlowConnector />
        <Stage label="What a measurement returns" items={outputs} marker="signal" />
      </div>
    </section>
  )
}

/** Decorative instrument reticle in the product's colours, for wide hero layouts. */
export function ProductReticle({ brand, className = '' }: { brand: ProductBrand; className?: string }) {
  const ticks = Array.from({ length: 72 }, (_, index) => index * 5)
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`} style={brandStyle(brand)}>
      <svg viewBox="0 0 400 400" className="h-full w-full">
        <defs>
          <radialGradient id="reticle-glow">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="70%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="url(#reticle-glow)" />
        <g className="origin-center motion-safe:animate-orbit-slow" style={{ transformBox: 'fill-box' }}>
          {ticks.map((angle) => (
            <line
              key={angle}
              x1="200"
              y1={angle % 30 === 0 ? 14 : 20}
              x2="200"
              y2="26"
              stroke="var(--accent)"
              strokeOpacity={angle % 30 === 0 ? 0.7 : 0.3}
              strokeWidth="1.2"
              transform={`rotate(${angle} 200 200)`}
            />
          ))}
          <circle cx="200" cy="12" r="4" fill="var(--signal)" />
        </g>
        <circle cx="200" cy="200" r="150" fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeDasharray="3 9" />
        <circle cx="200" cy="200" r="100" fill="none" stroke="var(--accent)" strokeOpacity="0.2" />
        <path d="M200 60 V120 M200 280 V340 M60 200 H120 M280 200 H340" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1.2" />
        <g fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round">
          <path d="M165 140 H148 A8 8 0 0 0 140 148 V165" />
          <path d="M235 140 H252 A8 8 0 0 1 260 148 V165" />
          <path d="M165 260 H148 A8 8 0 0 1 140 252 V235" />
          <path d="M235 260 H252 A8 8 0 0 0 260 252 V235" />
        </g>
        <rect x="186" y="186" width="28" height="28" rx="8" fill="var(--signal)" className="motion-safe:animate-pulse" />
        <rect x="170" y="170" width="60" height="60" rx="16" fill="none" stroke="var(--signal)" strokeOpacity="0.6" className="origin-center motion-safe:animate-lock-on" style={{ transformBox: 'fill-box' }} />
      </svg>
    </div>
  )
}
