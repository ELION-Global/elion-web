export interface NavItem {
  label: string
  href: string
  external?: boolean
}

// Primary navigation (docs/ELION_PLATFORM_BUILD_PLAN.md §2). "Live Sky" joins
// in Phase B, when that page exists.
export const navItems: NavItem[] = [
  { label: 'Mission', href: '/mission' },
  { label: 'Projects', href: '/projects' },
  { label: 'Tools', href: '/tools' },
  { label: 'Verification', href: '/verification' },
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
]

// Pages that are reachable from the footer but not the primary navigation.
export const footerItems: NavItem[] = [
  { label: 'Community', href: '/community' },
  { label: 'Research', href: '/research' },
  { label: 'Join ELION', href: '/join' },
]

export const ctaItem: NavItem = {
  label: 'Join ELION',
  href: '/join',
}
