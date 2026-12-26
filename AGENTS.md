# ELION AI ENGINEERING RULES

1. Read `/docs` before making architectural decisions.
2. Never invent project facts.
3. Never modify the official logo without explicit instruction.
4. Never expose secrets.
5. Prefer accessible, performant implementations.
6. Do not add dependencies without justification.
7. Preserve modular architecture.
8. Run tests before declaring completion.
9. Never make destructive changes without confirmation.
10. Keep documentation synchronized with architecture changes.

# WORKING ON THIS REPOSITORY

For an AI working here, and the person directing it. True on 26 December 2026. If something below
is no longer true, fixing it is a good contribution.

## Commands

```sh
git submodule update --init                 # vendor/skybridge: the tests and the site need it
npm ci
npm run type-check
npm run lint
npm test                                    # everything, a few seconds
node --test tests/site-contract.test.mjs    # one file
npm run build
npm run test:performance                    # needs a build
npm run test:static                         # builds the static site and probes it on port 31338
npm run audit
```

CI (`.github/workflows/quality.yml`) runs all of these and must be green. Pull requests from forks
run it too.

**Node:** use **20.19.0**, which is what CI uses. **Node 22 is broken for `npm test`**: it finds no
tests and fails (#55, being fixed in #56). `package.json` says `>=20.9.0`, which is true for running
the site but not yet for testing it.

## Where things are

| Path | What |
|---|---|
| `src/app/` | Pages |
| `src/content/` | Facts and words. Change these before changing a component |
| `src/content/live-snapshot.json`, `sgp4-verification.json`, `tle-snapshot.json` | Generated. The deploy refreshes them; do not edit by hand |
| `tests/` | Contracts between what the site says and what is true |
| `vendor/skybridge/` | A pinned copy of [SKYBRIDGE](https://github.com/ELION-Global/skybridge). Change it there, not here |

The SGP4 harness and the official reference files are in `vendor/skybridge/verification/sgp4/`. The
files in its `vendor/` folder are David A. Vallado's, not ours, and not under our licence. Its
`ATTRIBUTION.md` is the example to copy whenever you add someone else's work.

## Never change without being asked to

- The logo, or anything in `public/branding/`.
- Anything under `vendor/`.
- A published accuracy or agreement figure, or a tolerance. If a number looks wrong, open an issue
  and show the measurement.
- The access rules for products. This repository grants no access to anything and must not learn to.

## Agreement is not accuracy

Our SGP4 build **agrees** with the official files to about 0.1 mm. SGP4 itself is **accurate** to about
1 km at epoch. They differ by about seven powers of ten. Never write one as if it were the other, never
call the official implementations independent (they share a lineage), and never show an agreement figure
without saying on the same page what it does not prove. `tests/sgp4-findings.test.mjs` checks the last
part.

The official test set has five traps: 20413 is listed twice; the files follow two different modes, which
shows only at 23599; 24 rows hide in one line of the MATLAB file; 33334's row is a copy of 33333's; and
four element sets are malformed. The evidence, and what goes wrong if you miss each one, is in
SKYBRIDGE's `AGENTS.md`. This site explained the second one wrongly for three weeks. Plausible is not
checked.

## How the site should feel

Pictures and actions first, few words, clear to a school student and a professor alike. No walls of text,
no grids of text cards. Put detail in a `<details>` fold. Look at your change at 1440 and 390 pixels wide.
Say plainly what is an idea, what is built and what is measured.

## In every pull request

1. What changed, and the command that shows it works.
2. What it does **not** prove or cover. One honest sentence.
3. If you added a test: one deliberate mistake that makes it fail. #54 is the example to follow.

Saying that you used an AI is welcome and never held against you. It is not required.

## Known problems

- `npm test` on Node 22 (#55).
- Browser code is close to its ceiling: about 1,585 of 1,600 KiB. A new client component may fail
  `test:performance`; prefer server components, SVG and CSS.
- `npm run test:static` fails if something else is already using port 31338.
- `deploy.yml` (AWS) is not used. `pages.yml` is what publishes the site.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
