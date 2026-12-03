# Quality and delivery checks

The public site is verified through the following commands:

- `npm run type-check` verifies strict TypeScript compilation.
- `npm run lint` applies the Next.js ESLint rules through the ESLint CLI.
- `npm run test` checks public-content, accessibility-landmark, and security-header contracts.
- `npm run build` produces the optimized, standalone production output.
- `npm run test:performance` enforces **per-route** JavaScript budgets (`scripts/lib/route-budgets.mjs`): the JavaScript each pre-rendered page loads up front (640 KiB per route), on-demand chunks that no page loads up front, such as the Mission Console's 3D engine (960 KiB), and a 1.6 MiB ceiling on all chunks. Budgets were set from measured baselines; override them (`ROUTE_BUDGET_BYTES`, `ON_DEMAND_BUDGET_BYTES`, `PERFORMANCE_BUDGET_BYTES`) only with a documented performance review.
- `npm run test:smoke` launches the standalone output and validates the homepage, health endpoint, and key response headers.
- `npm run build:static` creates the isolated Cloudflare Pages proof-of-concept artifact in `out/` without changing the standalone Docker build.
- `npm run test:static` builds that artifact, verifies its separate JavaScript budget, and serves it locally to check public routes, generated metadata, assets, static health document, 404 behavior and Pages header policy.
- `npm run audit` fails for high- or critical-severity dependency advisories.

GitHub Actions runs all of these checks on pull requests and updates to `main`. The current automated checks are intentionally dependency-light; a browser-based accessibility audit should be added when the delivery environment supplies a maintained browser test runner.
