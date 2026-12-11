import Link from 'next/link'
import { asset } from '@/lib/constants'

/** Live Sky, the reason to come back: a moving picture and one button. */
export function LiveSkyTeaser() {
  return (
    <section aria-labelledby="sky-heading" className="bg-[#081229] py-24">
      <div className="container-elion grid grid-cols-1 items-center gap-12 md:grid-cols-2">
        <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden="true">
          <div className="absolute inset-0 rounded-full border border-dashed border-white/20 motion-safe:animate-orbit-slow">
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-400 shadow-[0_0_12px_#f472b6]" />
          </div>
          <div className="absolute inset-[12%] rounded-full border border-dashed border-white/25 [animation-duration:13s] motion-safe:animate-orbit-slow">
            <span className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8]" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset('/tools/earth-disc.webp')}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-[24%] h-[52%] w-[52%] rounded-full shadow-[0_0_70px_rgba(56,189,248,0.5)]"
          />
        </div>
        <div className="text-center md:text-left">
          <h2 id="sky-heading" className="text-4xl font-bold tracking-tight text-white sm:text-5xl text-balance">
            What&apos;s above you right now?
          </h2>
          <p className="mt-4 text-xl text-white/75 text-balance">Real satellites, computed in your browser. Nothing is sent anywhere.</p>
          <Link
            href="/sky"
            className="mt-8 inline-flex rounded-full bg-sky-400 px-7 py-3 font-semibold text-space-950 hover:bg-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Open Live Sky →
          </Link>
        </div>
      </div>
    </section>
  )
}
