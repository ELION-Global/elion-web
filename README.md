<div align="center">

<img src="public/branding/elion-logo-blend.png" alt="ELION" width="320" />

### Engineering for Humanity

**ELION is a global, open engineering initiative building peaceful technologies that improve human life** — from orbital infrastructure to humanitarian systems. International and open to everyone, regardless of nationality, background or belief.

[**Live site**](https://elion-global.github.io/elion-web) · [**Start here**](START_HERE.md) · [**Good first issues**](https://github.com/ELION-Global/elion-web/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) · [**Discussions**](https://github.com/ELION-Global/elion-web/discussions)

</div>

---

## New here? Start with one of these

You do **not** need space expertise, and you do **not** need to be a programmer. Pick whichever fits you:

| If you want to… | Go here |
|---|---|
| Write code (web, TypeScript, React) | [`good first issue` in this repo](https://github.com/ELION-Global/elion-web/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) |
| Write docs or improve explanations | [`type: docs` issues](https://github.com/ELION-Global/elion-web/issues?q=is%3Aissue+is%3Aopen+label%3A%22type%3A+docs%22) |
| Do research — **no coding at all** | [SKYBRIDGE research tasks](https://github.com/ELION-Global/skybridge/issues) · [LOVE research tasks](https://github.com/ELION-Global/love/issues) |
| Improve accessibility or design | [`area: web` issues](https://github.com/ELION-Global/elion-web/issues?q=is%3Aissue+is%3Aopen+label%3A%22area%3A+web%22) |
| Just say hello / propose your own idea | [Discussions → Ideas](https://github.com/ELION-Global/elion-web/discussions) |

**Claiming work is simple:** comment on the issue saying you'd like it. It's yours — no permission needed, no prior contribution history required. If you get stuck, say so on the issue; a half-finished attempt with a question is genuinely welcome.

Working with an AI? Point it at [AGENTS.md](AGENTS.md).

New to open source entirely? [START_HERE.md](START_HERE.md) explains how ELION is organized and walks through your first contribution.

## What ELION is building

- **[SKYBRIDGE](https://github.com/ELION-Global/skybridge)** — research into reusable orbital transportation infrastructure.
- **[LOVE](https://github.com/ELION-Global/love)** *(Long-Range Orbital Vehicle for Everyone)* — a peaceful, humanitarian space transportation concept.
- **This repository** — ELION's public website and the organization's shared documentation.

More will open as they take shape. Anyone can propose a project in [Discussions](https://github.com/ELION-Global/elion-web/discussions).

## Run the site locally

**Prerequisites:** Node.js **20.19.0** or newer (20.9+ required). That's all — no database, no API keys, no accounts.

```bash
git clone --recurse-submodules https://github.com/ELION-Global/elion-web.git
cd elion-web
npm ci
npm run dev
```

Already cloned without `--recurse-submodules`? Run `git submodule update --init` once. The
SKYBRIDGE Mission Toolkit lives in `vendor/skybridge` and powers the Tools and Verification pages.

Then open <http://localhost:3000>.

Prefer zero setup? Open this repo in **GitHub Codespaces** (Code → Codespaces → Create codespace) and everything is configured for you.

### Before you open a pull request

```bash
npm run lint
npm run type-check
npm run test
npm run build
```

All four should pass. If something fails and you can't tell why, open the PR anyway and say so — we'd rather help than have you give up.

<details>
<summary>Full command reference</summary>

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript, no emit |
| `npm run test` | Unit tests |
| `npm run test:performance` | Client JS budget check (1 MB) |
| `npm run test:smoke` | Boots the production build and probes it |
| `npm run build:static` | Static export to `out/` |
| `npm run test:static` | Static build + budget + static smoke test |
| `npm run audit` | `npm audit` at high severity |

</details>

## How the project is organized

- `src/` — application source (Next.js App Router, TypeScript, Tailwind)
- `docs/` — mission, vision, platform, principles, roadmap, architecture
- `docs/projects/` — pointers to the dedicated project repositories
- `public/branding/` — **brand assets. Please don't modify these**; the logo is treated as an immutable asset. Need a visual change? Open an issue and we'll discuss it.
- `tests/` — automated tests
- `scripts/` — build, static-export and verification scripts
- `vendor/skybridge/` — the [SKYBRIDGE](https://github.com/ELION-Global/skybridge) repository as a git submodule, pinned to an exact commit. The website imports the Mission Toolkit from here; it never keeps its own copy of a tool. Update it through the Dependabot pull request, whose CI re-runs every reference check.

Deployment notes live in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md); quality gates and the performance budget in [`docs/QUALITY.md`](docs/QUALITY.md).

## Community

- [Code of Conduct](https://github.com/ELION-Global/.github/blob/main/CODE_OF_CONDUCT.md)
- [Contributing guide](https://github.com/ELION-Global/.github/blob/main/CONTRIBUTING.md)
- [Governance](https://github.com/ELION-Global/.github/blob/main/GOVERNANCE.md)
- [Security policy](https://github.com/ELION-Global/.github/blob/main/SECURITY.md)

ELION is open to everyone and committed to peaceful, humanitarian purposes. Contributions are expected to be consistent with that.

## License

[Apache License 2.0](LICENSE) — © 2026 ELION
