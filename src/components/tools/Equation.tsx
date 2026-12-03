import katex from 'katex'

// Rendered at build time (server component): visitors receive finished HTML
// with MathML for screen readers, and no equation JavaScript is shipped.
// The LaTeX comes from the reviewed SKYBRIDGE catalogue, not from user input,
// and KaTeX's own output is HTML-safe (trust is disabled by default).
export function Equation({ latex }: { latex: string }) {
  const html = katex.renderToString(latex, { displayMode: true, throwOnError: true, output: 'htmlAndMathml' })
  return <div className="overflow-x-auto text-silver-100 py-1" dangerouslySetInnerHTML={{ __html: html }} />
}
