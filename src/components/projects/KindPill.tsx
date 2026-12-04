import type { Project } from '@/content/projects'

/** Says at a glance whether a project is an idea or something running today. */
export function KindPill({ project }: { project: Project }) {
  if (project.kind === 'product') {
    return <span className="inline-flex items-center gap-2 rounded-full bg-sky-400 px-3 py-1 text-sm font-semibold text-space-950">● Working today</span>
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#9CC9FF]/70 px-3 py-1 text-sm text-[#cfe4ff]">
      ✎ An idea we&apos;re designing
    </span>
  )
}
