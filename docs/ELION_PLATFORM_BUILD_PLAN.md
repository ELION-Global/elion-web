# ELION Platform Build Plan: everything on the ELION website

**Status: APPROVED by the owner on 2026-12-03. Phase A delivered on 2026-12-03; Phase B next.**

### Phase A delivery notes

- Delivered: SKYBRIDGE submodule and Dependabot updates; `/tools` hub and auto-generated
  tool pages (calculator, KaTeX equations, assumptions, build-time proof table, code snippet,
  shareable URL, JSON export); `/verification` with SGP4 re-verified on every Pages build;
  `/work` and `/work/[id]` from structured Work Units; status badges; new navigation;
  program pages showing tools, verification and open work.
- Deferred to Phase B: per-route JavaScript budgets (the global budget still applies and
  passes); "show your work" step-by-step values on tool pages; `/updates` (merged work and
  discussions in the live feed still link to GitHub until then); a Python snippet (with the
  Python port).
- New tool modules must be registered in two loaders (`src/lib/toolkit-server.ts` and
  `ToolCalculator`); the site's `toolkit-vectors` test fails with instructions if one is
  missing.
Owner: Jissal Gigi · Prepared: 2026-12-03

## 1. The goal in one sentence

Every ELION mission, project, tool, verification result, task and contributor is
presented **on the ELION website itself**, interactively and cleanly, while GitHub
works invisibly underneath as the engine that stores code, runs verification and
records contributions.

This is the architecture north star applied (`docs/ELION_ARCHITECTURE_NORTH_STAR.md`
§2): *GitHub is an implementation of a contract, never the contract itself.* The
site renders **ELION entities** (Tool, Work Unit, Verification Run, Contribution),
never raw GitHub pages.

### The one honest limit

Reading, exploring and using everything happens on the website. **Writing** (taking
a task, submitting work) still ends on GitHub, because the site is static and has
no accounts. That final step becomes a single clear button. Moving it on-site
requires ELION ID with a backend (Phase D), which costs money and adds a security
surface, so it waits until volume justifies it.

## 2. Site map

| Route | What it is | Built from |
|---|---|---|
| `/` | Home: mission, flagship interactive, live pulse, proof, projects | read model |
| `/mission` | What ELION is, why, principles. Short and unambiguous | content |
| `/technology` | How ELION builds: architecture, verification standard, open vs protected, data flow diagram | content |
| `/projects` | All programs with honest status badges | content + read model |
| `/projects/skybridge` | Program page: goal, status, tools built, verification, open work, roadmap | content + read model |
| `/projects/love` | Same structure as SKYBRIDGE | content + read model |
| `/tools` | Toolkit hub: every tool as a card, filter by domain and status | toolkit catalogue |
| `/tools/[tool]` | **Auto-generated** page per tool: calculator, equations, assumptions, reference vectors, code snippet | toolkit catalogue + vectors |
| `/tools/orbit-planner` | Flagship composite planner (full-screen Orbit Explorer + transfers) | toolkit |
| `/verification` | Proof dashboard: SGP4 results with charts, every tool's vectors, last verification time and commit | verification runs |
| `/sky` | Live Sky: real satellites (ISS, GPS, GEO) moving in real time, computed in the browser by verified SGP4 | CelesTrak TLEs + SGP4 |
| `/work` | Every open task (Work Unit) rendered on the site: deliverable, reference values, skills, difficulty | issues → work units |
| `/work/[id]` | One task in full, with a single "Take this task" button | issues → work units |
| `/people` | Contributors and what each has shipped | contribution records |
| `/updates` | Timeline of everything merged, opened and verified across all repos | read model |
| `/labs` | Showcase of protected projects: results and visuals only, never code (after the owner's integration plan) | owner-curated content |
| `/join`, `/community`, `/about` | Existing pages, re-linked to on-site destinations | content |

Navigation: **Mission · Projects · Tools · Verification · Live Sky · Work · About**,
plus the gold **Join ELION** button.

## 3. Data architecture: GitHub underneath, ELION on top

```
 SUBSTRATE (GitHub, CelesTrak)           BUILD (Pages workflow)                  SITE (static)
 ─────────────────────────────           ──────────────────────                  ─────────────
 skybridge repo: toolkit code,   ──►  git submodule, pinned commit   ──►  /tools pages import the
   catalogue, reference vectors        site CI re-runs every vector         real functions
 skybridge CI: SGP4 verification ──►  re-run at build (g++ on runner) ──►  /verification charts
 issues (structured forms)       ──►  adapter → WorkUnit JSON         ──►  /work, /work/[id]
 merged PRs, discussions         ──►  adapter → Contribution JSON     ──►  /people, /updates, home
 CelesTrak TLEs (every 6 h max)  ──►  snapshot JSON                   ──►  /sky (browser SGP4)
                                       + data escrow export (north star §4)
```

### 3.1 Toolkit: one source of truth

- Mount the SKYBRIDGE repo as a **git submodule** (`vendor/skybridge`) pinned to an
  exact commit. The site imports the toolkit's functions, catalogue and vectors
  directly; the duplicate `src/lib/orbital-mechanics.mjs` is removed.
- **Dependabot (`gitsubmodule`)** opens a PR whenever SKYBRIDGE advances. The site's
  CI re-runs every reference vector before it can merge, so **an unverified tool can
  never reach the website**.
- A contributor who adds a tool in SKYBRIDGE gets a **new page on the website
  automatically**, generated from the catalogue entry. No website work needed.

### 3.2 Verification shown as live proof

- The Pages build **re-runs the SGP4 verification itself** (about 10 s on the
  runner) and publishes the results as JSON. The page can then state, truthfully:
  *"Re-verified when this page was built, on <date>, from commit <sha>."*
- Charts: position difference against time for each reference implementation, the
  each reference compared in its own operation mode, and tolerance lines.

### 3.3 Work Units, not issues

- New **structured issue form** for tasks, with fields: summary, deliverable,
  reference values, skills, difficulty, estimated effort, verification method,
  requirement ID (`SKY-…`). This is the north star's §4 discipline.
- The site renders those **fields** natively. No raw markdown from GitHub is ever
  injected, which is cleaner and safer.
- Existing tasks #5–#13 are migrated into the form structure.

### 3.4 Freshness and safety

- Rebuild on every push to either repo and every 6 hours. Cross-repo triggering
  needs a fine-grained token stored as a repository secret (**owner action**).
- Moderation stays maintainer-gated: merged work, maintainer posts and
  maintainer-labelled tasks only.
- **Data escrow:** each build also writes the full read model to a versioned JSON
  export, so ELION's history never lives only inside GitHub.

## 4. Tool page specification (applies to every tool)

1. **Header:** name, one-line purpose, domain, status badge (see §6), version.
2. **Calculator:** labelled inputs with units, valid ranges and instant validation;
   results update as you type; sensible defaults with real-world presets.
3. **Visual:** a diagram or plot where it adds understanding (orbits, transfer
   ellipses, Δv waterfall), never decoration.
4. **Equations:** typeset and rendered at build time, with no runtime cost.
5. **Show your work:** step-by-step intermediate values for the current inputs.
6. **Assumptions:** listed as chips from the catalogue, such as "Two-body",
   "Circular orbits" or "Impulsive burns".
7. **Proof:** reference vectors table with input, expected value, source and a ✓
   from the build's own run.
8. **Use it:** copyable code snippet (JavaScript now, Python when the port exists),
   with the inputs pre-filled.
9. **Share:** the URL encodes the inputs, so an engineer can send an exact case;
   export the result as JSON or CSV.
10. **Credits:** who built and verified the tool, linked to `/people`.
11. **Quality:** fully keyboard-operable, screen-reader announcements for results,
    reduced-motion support, works on a phone.

## 5. Flagship interactive experiences

| Experience | What visitors do | Engineering basis |
|---|---|---|
| **Orbit Planner** | Plan LEO → target orbit: Hohmann, then plane change, bi-elliptic and rendezvous as tools land; Δv waterfall and timeline | toolkit tools, each verified |
| **Live Sky** | Watch the ISS, GPS and geostationary satellites in real time on a globe; click one for its altitude, speed and next pass | SGP4 **ported to TypeScript and verified with the same harness** against Fortran, MATLAB and Java (becoming a fourth verified implementation) |
| **Verification dashboard** | Explore error plots, filter by satellite, see the five traps explained | SGP4 harness output |
| **3D orbit viewer** | Rotate orbits in 3D, see inclination and plane changes | WebGL, loaded only on routes that need it |
| **Mission Designer** (later) | Chain tools into a full mission (launch → parking orbit → transfer → rendezvous) with a Δv and propellant budget; save and share | toolkit + rocket equation |

## 6. Clarity: one status language everywhere

Every mission, project, tool and claim carries exactly one status badge:

`Concept` → `Study` → `Prototype` → `Built` → `Verified`

- **Verified** requires published evidence that CI re-checks (reference vectors or
  an independent comparison).
- The site never shows a number that is not backed by a cited source or a
  verification run. This is the same rule as the SKYBRIDGE charter ("treat it as a
  bug and flag it").
- `/technology` explains, in plain language, what ELION builds, how it is verified,
  what is open and what is protected.

## 7. Design system

- **Character:** clean, calm, engineering-grade: dense with real data, never
  cluttered. The existing ELION palette, logo and typography stay unchanged.
- **Colour meaning:** gold = action or primary result; blue = reference data or
  navigation; green = verified; amber = assumption or warning.
- **Numbers:** tabular figures, units always shown, significant figures matched to
  the model's validity.
- **Components:** `ToolCard`, `UnitInput`, `ResultPanel`, `EquationBlock`,
  `AssumptionChips`, `VectorTable`, `StatusBadge`, `VerificationBadge`,
  `CodeSnippet`, `ShareButton`, `TimelineItem`, `WorkUnitCard`, and in-house
  lightweight SVG charts (no heavy chart library).
- **Motion:** only where it explains (orbits, transitions between results), always
  respecting reduced motion, paused off-screen.

## 8. Performance and quality gates

- Replace the single global JavaScript budget with **per-route budgets**: home and
  content pages stay light, tool pages stay small, and only `/sky` and the 3D viewer
  may load WebGL.
- Every tool page is smoke-tested in CI: it renders and its in-browser results match
  the reference vectors.
- Accessibility and performance targets: Lighthouse ≥ 95 on every route.
- New dependencies, each justified when proposed: build-time equation typesetting,
  and a WebGL library for `/sky` and 3D only.

## 9. Phases

| Phase | Delivers | Done when |
|---|---|---|
| **A. Foundation** | Submodule toolkit; read model; `/tools` hub and auto-generated tool pages; `/verification`; `/work`; new navigation; status badges; per-route budgets | Every existing tool, verification result and task is fully usable on the site without visiting GitHub |
| **B. Flagships** | Full Orbit Planner; TypeScript SGP4 verified by the harness; Live Sky; 3D viewer; `/people`, `/updates`, `/technology` | Live Sky runs on verified SGP4; each new SKYBRIDGE tool appears automatically |
| **C. Mission Designer** | Chained mission planning, Δv and propellant budget, shareable mission files; Python toolkit port | A complete LEO → GEO mission can be designed, shared and reproduced |
| **D. Gated on funding and need** | ELION ID (on-site contribution), AI assistant grounded in the tool catalogue, `/labs` protected tools with access control | Justified by contributor volume or funding (north star §5) |

## 10. Owner's projects (awaiting the owner's integration plan)

Principles proposed so far: results and visuals only on the public site; code in
private repositories with team-based access; written IP/NDA agreements before
anyone gets access; legal advice before raising investment.

## 11. Risks and honest constraints

- Static hosting: no accounts or on-site writes until Phase D.
- GitHub API limits: fine with the build token (1,000 requests per hour).
- CelesTrak: fetch at build time only, no more than every 6 hours, credited on
  `/sky`.
- Porting SGP4 to TypeScript is real work; it ships only after it passes the same
  three-way verification.
- GitHub Actions outages delay deploys (as on 2026-12-02); the site keeps serving the
  last good build.

## 12. Decisions needed from the owner

1. Approve the site map and navigation (§2).
2. Approve the git submodule plus Dependabot approach for the toolkit (§3.1).
3. Approve the structured task form and migration of #5–#13 (§3.3).
4. Create the fine-grained token secret for cross-repo rebuilds (§3.4), with steps
   provided.
5. Approve the two justified dependencies (§8).
6. Approve starting **Phase A**.
