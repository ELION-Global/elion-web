import Link from 'next/link'
import type { ReactNode } from 'react'

// Internal paths stay on the site (client-side navigation, same tab).
// External URLs open in a new tab and say so to screen readers.
export function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
