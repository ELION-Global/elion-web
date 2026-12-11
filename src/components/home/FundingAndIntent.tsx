import Link from 'next/link'
import { asset } from '@/lib/constants'
import { projects } from '@/content/projects'

/**
 * Bottom of the homepage: what pays for the work (the commercial product), and
 * the long-term intent, stated once and plainly as concepts.
 */
export function FundingAndIntent() {
  const products = projects.filter((project) => project.kind === 'product')
  const programs = projects.filter((project) => project.kind === 'research')
  return (
    <section aria-label="What funds the work, and long-term intent" className="bg-[#081229] py-20">
      <div className="container-elion space-y-10 text-center">
        {products.map((product) => (
          <Link key={product.id} href={product.href} className="group mx-auto flex max-w-3xl flex-col items-center gap-4 sm:flex-row sm:text-left">
            {product.product && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset(product.product.brand.mark)} alt="" loading="lazy" decoding="async" className="h-14 w-14 shrink-0" />
            )}
            <p className="text-lg text-white/80">
              <span className="font-semibold text-white">What funds the work: {product.name}.</span> {product.plain} It is
              ELION&apos;s commercial arm, and it exists to pay for this open work.{' '}
              <span className="whitespace-nowrap font-semibold text-sky-300 group-hover:text-sky-200">See it →</span>
            </p>
          </Link>
        ))}
        <p className="mx-auto max-w-3xl text-white/55">
          Long-term intent, concepts only:{' '}
          {programs.map((program, index) => (
            <span key={program.id}>
              {index > 0 && ' · '}
              <Link href={program.href} className="text-white/75 underline underline-offset-4 hover:text-white">
                {program.name}
              </Link>
            </span>
          ))}
          . Nothing in them is built yet.
        </p>
      </div>
    </section>
  )
}
