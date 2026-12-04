export interface NavItem {
  label: string
  href: string
  external?: boolean
}

// Primary navigation (docs/ELION_PLATFORM_BUILD_PLAN.md §2). The Mission
// Console is ELION's front door; Live Sky shows real satellites over the visitor.
export const navItems: NavItem[] = [
  { label: 'Console', href: '/console' },
  { label: 'Live Sky', href: '/sky' },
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
