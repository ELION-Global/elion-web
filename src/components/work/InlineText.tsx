// Renders Work Unit text: plain text with `inline code` spans. The text has
// already been reduced to plain text at build time (scripts/lib/work-units.mjs),
// and React escapes everything here, so no markup from GitHub can be injected.
export function InlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
          <code key={index} className="px-1 py-0.5 rounded bg-space-950 border border-space-700 text-[0.85em] text-silver-200">
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  )
}
