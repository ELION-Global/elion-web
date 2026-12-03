// Converts a GitHub issue that follows the Work Unit form into an ELION Work
// Unit record (docs/ELION_ARCHITECTURE_NORTH_STAR.md §3.3). Only plain text is
// kept: links become their text, emphasis markers are dropped, and inline code
// is preserved as backtick spans that the site renders itself. No raw markdown
// or HTML from GitHub is ever passed to the website.

const SECTION_KEYS = {
  summary: 'summary',
  deliverable: 'deliverable',
  'reference values': 'reference',
  'how it is verified': 'verification',
  skills: 'skills',
  difficulty: 'difficulty',
  'estimated effort': 'effort',
  'requirement id': 'requirement',
}

const DIFFICULTIES = new Set(['Starter', 'Intermediate', 'Advanced'])
const EFFORTS = new Set(['A few hours', 'A few days', 'A week or more'])
const MAX_TEXT = 600

export function plainText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,;:])/g, '$1$2')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT)
}

function isEmpty(value) {
  return !value || /^_?no response_?$/i.test(value.trim())
}

function splitSections(body) {
  const sections = {}
  const parts = String(body ?? '').replace(/\r\n/g, '\n').split(/^###\s+/m)
  for (const part of parts.slice(1)) {
    const newline = part.indexOf('\n')
    const heading = (newline === -1 ? part : part.slice(0, newline)).trim().toLowerCase()
    const key = SECTION_KEYS[heading]
    if (key) sections[key] = (newline === -1 ? '' : part.slice(newline + 1)).trim()
  }
  return sections
}

function bulletList(value) {
  if (isEmpty(value)) return []
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => plainText(line.replace(/^[-*]\s+/, '')))
    .filter(Boolean)
}

function referenceTable(value) {
  if (isEmpty(value)) return { note: '', rows: [] }
  const lines = value.split('\n').map((line) => line.trim())
  const tableLines = lines.filter((line) => line.startsWith('|'))
  const note = plainText(lines.filter((line) => line && !line.startsWith('|')).join(' '))
  const rows = tableLines
    .map((line) => line.replace(/^\||\|$/g, '').split('|').map((cell) => plainText(cell)))
    .filter((cells) => cells.length >= 2 && !cells.every((cell) => /^:?-{3,}:?$/.test(cell)))
    .slice(1)
    .map(([caseLabel, expected]) => ({ case: caseLabel, expected }))
  return { note, rows }
}

/** Returns the structured fields, or null when the issue does not follow the Work Unit form. */
export function parseWorkUnitBody(body) {
  const sections = splitSections(body)
  if (!sections.summary || !sections.deliverable) return null
  const reference = referenceTable(sections.reference)
  const difficulty = plainText(sections.difficulty)
  const effort = plainText(sections.effort)
  return {
    summary: plainText(sections.summary.replace(/\n+/g, ' ')),
    deliverable: bulletList(sections.deliverable),
    referenceNote: reference.note,
    referenceRows: reference.rows,
    verification: bulletList(sections.verification),
    skills: isEmpty(sections.skills)
      ? []
      : plainText(sections.skills).split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 8),
    difficulty: DIFFICULTIES.has(difficulty) ? difficulty : null,
    effort: EFFORTS.has(effort) ? effort : null,
    requirement: isEmpty(sections.requirement) ? null : plainText(sections.requirement).slice(0, 40),
  }
}

/** First paragraph of an unstructured issue, as plain text (fallback summary). */
export function fallbackSummary(body) {
  const paragraph = String(body ?? '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith('#') && !block.startsWith('|') && !block.startsWith('-'))
  return plainText((paragraph ?? '').replace(/\n+/g, ' '))
}
