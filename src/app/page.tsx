import { VerificationHero } from '@/components/home/VerificationHero'
import { LiveSkyTeaser } from '@/components/home/LiveSkyTeaser'
import { CrewCall } from '@/components/home/CrewCall'
import { FundingAndIntent } from '@/components/home/FundingAndIntent'

// One claim first (the SGP4 traps and the harness), then the reason to return
// (Live Sky), the open seats, and only then what funds the work and the
// long-term intent.
export default function HomePage() {
  return (
    <>
      <VerificationHero />
      <LiveSkyTeaser />
      <CrewCall />
      <FundingAndIntent />
    </>
  )
}
