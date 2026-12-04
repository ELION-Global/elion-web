// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver, Yep) that the site
// changed, so new pages are found in hours rather than weeks. Google does not
// take part in IndexNow; it finds the site map through the root robots.txt.
//
// The key is public by design: IndexNow verifies ownership by fetching the key
// file (public/<key>.txt) from the site itself. Never fails the workflow.
import { readdir, readFile } from 'node:fs/promises'

const SITE = process.env.SITE_URL ?? 'https://elion-global.github.io/elion-web'

async function main() {
  const keyFile = (await readdir(new URL('../public/', import.meta.url))).find((name) => /^[0-9a-f]{32}\.txt$/.test(name))
  if (!keyFile) throw new Error('no IndexNow key file in public/')
  const key = (await readFile(new URL(`../public/${keyFile}`, import.meta.url), 'utf8')).trim()

  const sitemap = await (await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(20_000) })).text()
  const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).slice(0, 10_000)
  if (urlList.length === 0) throw new Error('the deployed site map lists no URLs')

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList }),
    signal: AbortSignal.timeout(20_000),
  })
  console.log(`IndexNow: ${urlList.length} URLs submitted, HTTP ${response.status}`)
}

main().catch((error) => {
  console.warn(`IndexNow skipped: ${error.message}`)
})
