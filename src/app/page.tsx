import { HeroSection } from '@/components/sections/HeroSection'
import { OrbitExplorer } from '@/components/sections/OrbitExplorer'
import { MissionSection } from '@/components/sections/MissionSection'
import { ProjectsSection } from '@/components/sections/ProjectsSection'
import { LiveWorkshopSection } from '@/components/sections/LiveWorkshopSection'
import { RoadmapSection } from '@/components/sections/RoadmapSection'
import { CommunitySection } from '@/components/sections/CommunitySection'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <OrbitExplorer />
      <MissionSection />
      <ProjectsSection />
      <LiveWorkshopSection />
      <RoadmapSection />
      <CommunitySection />
    </>
  )
}
