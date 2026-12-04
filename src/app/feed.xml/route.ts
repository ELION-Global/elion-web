import { SITE } from '@/lib/constants'
import { LIVE } from '@/lib/live-data'

// The ELION mission log as an Atom feed: follow the work in any feed reader,
// with no account and nothing sent to anyone. Rebuilt with the site.
export const dynamic = 'force-static'

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function GET() {
  const entries = (LIVE.missionLog ?? []).slice(0, 40)
  const updated = entries[0]?.date ?? LIVE.generatedAt
  const items = entries
    .map((entry) => {
      const link = entry.workUnitId ? `${SITE.url}/work/${entry.workUnitId}` : entry.url
      const kind = entry.kind === 'merged' ? 'Finished' : 'New task'
      return `  <entry>
    <title>${escape(`${kind}: ${entry.title}`)}</title>
    <link href="${escape(link)}"/>
    <id>${escape(entry.url)}</id>
    <updated>${escape(entry.date)}</updated>
    <author><name>${escape(entry.actor)}</name></author>
    <category term="${escape(entry.station)}"/>
  </entry>`
    })
    .join('\n')

  const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>ELION mission log</title>
  <subtitle>Work finished and new tasks opened across ELION.</subtitle>
  <link href="${escape(SITE.url)}"/>
  <link rel="self" href="${escape(`${SITE.url}/feed.xml`)}"/>
  <id>${escape(`${SITE.url}/feed.xml`)}</id>
  <updated>${escape(updated)}</updated>
${items}
</feed>
`
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } })
}
