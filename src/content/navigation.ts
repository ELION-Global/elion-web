export interface NavItem {
  label: string
  href: string
  external?: boolean
}

// Five destinations (Live Sky, Verification, Work, About and the Join button).
// Everything else is reached from these pages and from the footer.
export const navItems: NavItem[] = [
  { label: 'Live Sky', href: '/sky' },
  { label: 'Verification', href: '/verification' },
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
]

// Folded into the five above, and always reachable from the footer.
export const footerItems: NavItem[] = [
  { label: 'Mission Console', href: '/console' },
  { label: 'Tools', href: '/tools' },
  { label: 'Projects', href: '/projects' },
  { label: 'Mission', href: '/mission' },
  { label: 'Community', href: '/community' },
  { label: 'Research', href: '/research' },
  { label: 'Join', href: '/join' },
]

export const ctaItem: NavItem = {
  label: 'Join',
  href: '/join',
}
