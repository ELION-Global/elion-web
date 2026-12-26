import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { WhichIsMine } from '@/components/identify/WhichIsMine'
import { IDENTIFY_CODE_URL, IDENTIFY_REAL, IDENTIFY_TRIALS } from '@/content/identify-results'

export const metadata: Metadata = buildMetadata({
  title: 'Which one is mine?',
  description:
    'Many satellites leave one rocket and look the same. Find yours from the Doppler shift of its radio signal, in your browser, with an honest answer when the recording cannot tell.',
  path: '/tools/which-is-mine',
})

export default function WhichIsMinePage() {
  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: 'radial-gradient(120% 80% at 50% 0%, #1d4e89 0%, #12305e 38%, #0b1a3a 74%, #081229 100%)' }}>
      <div className="container-elion">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">Which one is mine?</h1>
          <p className="mx-auto mt-4 max-w-2xl text-xl text-white/75 text-balance">One rocket, many satellites. Find yours by how its radio signal bends.</p>
        </header>

        <WhichIsMine />

        <section aria-labelledby="why-heading" className="mx-auto mt-24 max-w-3xl text-center">
          <h2 id="why-heading" className="text-3xl font-bold text-white text-balance sm:text-4xl">Noise can wear your satellite&apos;s name.</h2>
          <p className="mt-4 text-xl text-white/80 text-balance">
            A receiver bends its recording to follow the satellite you expect. So even empty noise fits that satellite best. This tool asks first if anything is there.
          </p>
        </section>

        <div className="mx-auto mt-16 max-w-3xl">
          <details className="group">
            <summary className="cursor-pointer list-none text-center text-lg font-semibold text-amber-200 hover:text-amber-100">
              <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">▸</span>
              How it was tested, for engineers
            </summary>
            <div className="mt-6 space-y-5 leading-relaxed text-white/75">
              <table className="w-full text-left">
                <caption className="sr-only">Results of the trials</caption>
                <thead>
                  <tr className="text-white">
                    <th scope="col" className="py-2 pr-3">Recording</th>
                    <th scope="col" className="py-2 pr-3 text-right">Named right</th>
                    <th scope="col" className="py-2 pr-3 text-right">Declined</th>
                    <th scope="col" className="py-2 text-right">Named wrong</th>
                  </tr>
                </thead>
                <tbody>
                  {IDENTIFY_TRIALS.map((row) => (
                    <tr key={row.name} className="border-t border-white/10">
                      <th scope="row" className="py-2 pr-3 font-normal">{row.name}</th>
                      <td className="py-2 pr-3 text-right">{row.right}</td>
                      <td className="py-2 pr-3 text-right">{row.declined}</td>
                      <td className="py-2 text-right">{row.wrong}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                These recordings are computer-made, by separate code (python-sgp4 and its own geometry), from real published orbits and real station positions. &ldquo;Declined&rdquo; means the
                tool said there was no signal, none of these, or that several were left.
              </p>
              <p>
                <strong className="text-white">Real recordings.</strong> Of {IDENTIFY_REAL.recordings} public ones, it named {IDENTIFY_REAL.right}, all matching the satellite SatNOGS had
                assigned, and declined {IDENTIFY_REAL.declined}: those hold ground transmitters, noise, or a line the receiver may have drawn. Simply picking the best fit named the followed
                satellite in 75 of 75 recordings of pure random noise.
              </p>
              <p>
                For each satellite the tool finds how many seconds early or late it would have to be to match the recording. A line of points must stand out from noise that fills the whole
                recorded window (a likelihood ratio). Steady tones from the ground are found and set aside. How far a satellite may stray from its published orbit comes from 1,497 pairs of
                real orbits: typically 0.2 seconds within two days, and up to 17 seconds after a week.
              </p>
              <p>
                <strong className="text-white">What this does not show.</strong> Three real recordings are few, and real ones are messier than made ones. When the real satellite was missing from the list, the tool once named a neighbour flying three seconds ahead of it, at 95% sure. Below 99% it says &ldquo;probably&rdquo;. A name here is strong evidence, not proof: confirm it by decoding
                your own satellite&apos;s data. Orbits just after launch can be worse than the ones measured. High orbits (over 225 minutes) are not covered.
              </p>
              <p>
                Identifying satellites by Doppler is not new. <a className="underline underline-offset-4 hover:text-white" href="https://github.com/cbassa/strf">strf</a> and{' '}
                <a className="underline underline-offset-4 hover:text-white" href="https://github.com/RYSATNOGS/satnogs-id">satnogs-id</a> do it with more control. The four real example
                recordings come from <a className="underline underline-offset-4 hover:text-white" href="https://satnogs.org">SatNOGS</a> volunteers, through{' '}
                <a className="underline underline-offset-4 hover:text-white" href="https://huggingface.co/datasets/ryroeu/satnogs-id-doppler">this dataset</a> (CC BY-SA 4.0), thinned and
                rounded. Orbits: Space-Track through SatNOGS, and CelesTrak. <a className="underline underline-offset-4 hover:text-white" href={IDENTIFY_CODE_URL}>The code</a> is open.
              </p>
            </div>
          </details>
          <p className="mt-14 text-center text-lg text-white/75">
            Did it get yours right or wrong?{' '}
            <Link href="/join" className="font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100">Tell us</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
