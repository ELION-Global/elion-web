import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      '.artifacts/**',
      'vendor/**',
      // Browser profiles captured while checking the live site. These hold
      // minified third-party extension bundles, not project source, and
      // linting them buries real findings under thousands of irrelevant ones.
      '**/chrome-profile/**',
    ],
  },
  ...coreWebVitals,
  ...typescript,
]

export default config
