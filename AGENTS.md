# AGENTS.md — enlace-city-sim

Instructions for any agent working in this repository. Written on 2026-12-21 from § 10 of the
hub's `initiatives/enlace-city-sim-demo-1-stack-setup/ARCHITECTURE.md`, before that initiative's
build. It will be refreshed against the code that build lands. Until then, the stack, commands and
layout below describe the planned repository, and this repository holds only `README.md` and this
file.

## What this repository is

`enlace-city-sim` is the demo repository of the enlace project: an interactive, animated
demonstration of how Enlace market mechanisms influence urban logistics. It is a member of the
enlace planning hub (the project brain). The hub registers it in its `repos.yaml` with the
capability `project demonstration` and mounts it as the submodule `repos/enlace-city-sim`.

**The hub is the authority** for what the product is, which decisions bind this repository, and
how work is planned and dispatched into it. Read it there rather than restating it here:

- its `AGENTS.md` is the constitution;
- `knowledge/` holds the product facts;
- `planning/architecture-spine.md` holds the cross-repository invariants (`AD-n` ids);
- `initiatives/enlace-city-sim-demo-1-stack-setup/ARCHITECTURE.md` holds this repository's
  toolchain decisions (`AI-1` to `AI-10`);
- `initiatives/enlace-city-sim-demo-2-feature/` holds the demo itself.

Never restate a hub decision in this repository; cite its id.

## Where the method lives: at the hub, not here

This repository holds **no `_bmad/`, no `.claude/skills/` and no agent personas, and it is not
meant to.** The BMAD method at its pinned version, the skills a dispatched agent runs, the
personas and the initiative package all live in the hub (`_bmad/`, `.claude/skills/`,
`orchestrator-package/`, `agents/`).

A build Run is started **on the hub**, with this repository mounted as the submodule
`repos/enlace-city-sim`. The agent works in this folder and reads its spec at the hub. So:

- do not install BMAD here;
- do not add a skills folder;
- do not treat the absence of `_bmad/` as something to fix.

This is the design (the owner's decision of 2026-12-21: the agents are at the brain level). The
only instruction file this repository carries is this one; `CLAUDE.md` only imports it.

## The paradigm

A statically built Astro site with exactly one client-only React island, and **no runtime
server**: GitHub Pages serves files.

- The page shell, its markup and its CSS are produced at build time.
- Everything that needs a browser lives inside the island, mounted in the browser only and never
  rendered on the server. In the feature work, that includes everything that needs WebGL.
- Nothing in this repository may assume a request handler, an API route, SSR, or an environment
  variable at runtime.

## The stack, pinned

| Part | Version and rule |
| --- | --- |
| Node | `24.20.0` in `.nvmrc`, and `engines.node` `>=24.20.0 <25`. CI reads the version from `.nvmrc`, never a literal. |
| Package manager | npm only, with `package-lock.json` committed. |
| Site | Astro `7.5.2`, static output, `site: 'https://rebecamurillo.github.io'`, `base: '/enlace-city-sim'`. |
| Components | React `19.3.1` through `@astrojs/react` `7.1.10`. |
| Styles | Tailwind CSS `4.3.5` through `@tailwindcss/vite`. **Never** `@astrojs/tailwind`, which is the Tailwind 3 integration. |
| Types | TypeScript inside `^6` (`6.0.3`) with `@astrojs/check` `0.9.12`. **Not TypeScript 7**: `@astrojs/check` refuses it and `astro check` breaks. |
| Lint and format | Biome `2.6.11`, the only linter and formatter. |
| Unit tests | Vitest `5.1.2` with `@testing-library/react` and `jsdom`. |
| End-to-end tests | Playwright `1.66.1`, chromium only. |
| Map and state | deck.gl `9.4.2` (`core`, `layers`, `geo-layers`, `mesh-layers`, `react`, and `widgets`, a required peer of `@deck.gl/react`) and zustand `5.1.0`. Installed and resolving; they draw nothing until the feature work. |

## The three commands the hub runs

The hub registers these strings in its `repos.yaml` and in every initiative's `epics.yaml`. Each
one exited 0 before it was registered, and the hub refuses a command without such a record.

| Kind | String, run from the hub's root | What it runs |
| --- | --- | --- |
| `install` | `cd repos/enlace-city-sim && npm ci && npx playwright install chromium` | Installs exactly the committed lockfile, then the one browser the smoke test needs. |
| `test` | `cd repos/enlace-city-sim && npm run test` | `vitest run`, unit tests only. It is the per-story verify command, so it stays fast and must not need a built site. |
| `quality_gate` | `cd repos/enlace-city-sim && npm run gate` | `npm run check` (`astro check`), then `npm run lint` (`biome check .`), `npm run test`, `npm run build` (`astro build`) and `npm run e2e` (`playwright test`). The build must exist before the smoke test can load it. |

From inside this repository, the same commands without the `cd`: `npm ci`, `npm run test`,
`npm run gate`.

## Folder layout

| Path | Holds |
| --- | --- |
| `src/pages/index.astro` | The page shell. |
| `src/styles/global.css` | The Tailwind entry. |
| `src/islands/placeholder/` | The one island: `label.ts` (the one visible string), `stack.ts` (the deck.gl and zustand resolution probe), `Placeholder.tsx` (the island), and their unit tests. |
| `e2e/smoke.spec.ts` | The end-to-end smoke test. |
| `scripts/preview-foreground.mjs` | The foreground preview server Playwright starts. |
| `.github/workflows/gate.yml` | The quality gate. |
| `.github/workflows/deploy.yml` | The GitHub Pages deployment. |
| Root | `astro.config.mjs`, `tsconfig.json`, `biome.json`, `vitest.config.ts`, `playwright.config.ts`, `.nvmrc`, `.editorconfig`. |

## Four traps this repository has already hit

Each was found by running it, and none is obvious from the code alone.

1. **`typescript@latest` breaks `npm run check`.** `@astrojs/check` accepts TypeScript
   `^5 || ^6`, and the latest is 7. Keep TypeScript inside `^6`.
2. **Biome reports imports used only in `.astro` template markup as unused.** It reads the
   frontmatter script without the template, so the page shell's own imports look dead.
   `biome.json` turns `lint/correctness/noUnusedImports` off for `**/*.astro` and nothing wider.
   Do not widen that override, and do not delete an import just because Biome stopped flagging
   it.
3. **`astro preview` always runs in the background.** The CLI starts a background server and
   returns exit 0 immediately, so Playwright's `webServer` reports "Process from
   config.webServer exited early". `scripts/preview-foreground.mjs` uses Astro's programmatic
   `preview()` API, which stays in the foreground. `npm run preview` is still the command for
   people; the wrapper is only for the test server.
4. **`npm audit` reports 15 advisories (7 moderate, 8 high), all through deck.gl.**
   - The root cause is a denial-of-service in the ICNS parser of `image-size`. It is reached
     through `texture-compressor`, `@loaders.gl/textures`, `@loaders.gl/gltf` and
     `@luma.gl/gltf`, from `@deck.gl/mesh-layers` and `@deck.gl/geo-layers`.
   - `npm audit fix --force` downgrades deck.gl.
   - The gate does not run `npm audit`, on purpose: this site runs no server and parses no
     images, and the fix belongs upstream.
   - Do not add an audit step, and do not pin a deck.gl version to silence it. If a real
     exposure appears once the feature initiative draws a map, that is an initiative's
     decision, not a story's.

## Invariants an agent must not break

Each is an `AI-n` of the hub architecture named above. Cite the id rather than restating the rule.

- **`AI-1`: Node only, no credential.** No command, script or workflow step installs Python,
  reaches another repository, or needs a token for a private one. The three commands must exit 0
  in a clone with only this repository and the pinned Node: no global install, no manual step, no
  `.env`.
- **`AI-2`: the npm script names are the contract.** The names are `build`, `preview`, `check`,
  `lint`, `format`, `test`, `e2e` and `gate`. What a script does internally may change; its name
  and its exit-code contract may not. Renaming one invalidates every verified command string in
  the hub, and the hub's gate then refuses the plan. Add a script rather than rename one.
- **`AI-3`: static output under a fixed base.** Never hand-write an absolute asset path; links and
  assets go through Astro's base handling. Anything that loads a URL in a test loads it under
  `/enlace-city-sim/`, never at the root. This prevents a page that works at `localhost:4321/`
  but returns 404 for every asset at the Pages URL.
- **`AI-4`: exactly one island, client-only.** One component, mounted `client:only="react"`. A
  second island, or `client:load`, `client:visible` or `client:idle` anywhere, is a scope change
  that belongs to an initiative, not to a story.
- **`AI-5`: `data-island="placeholder"` is the mount probe.** The island's root element carries
  it. Because the island is `client:only`, the attribute is absent from the built HTML in `dist/`
  and appears in the live DOM only after the browser mounts the island, which proves the island
  ran. Do not check a mount through any other selector, and do not put the attribute on anything
  rendered at build time.
- **`AI-6`: one visible string, one source.** `src/islands/placeholder/label.ts` exports the name
  the page shows. The page shell renders it at build time; the unit test and the smoke test import
  it from there. The island itself renders no text. Never type the string a second time.
- **`AI-7` and `AI-8`: one lockfile, one pinned runtime.** Use `npm ci`, never `npm install`, in
  CI and in any verification. A second lockfile anywhere in the repository is a defect. Two runs
  of `install` on one commit produce the same tree.
- **`AI-9`: nothing publishes from a build branch.** The only automatic trigger in `deploy.yml` is
  a push to `main`; `workflow_dispatch` is the manual way to publish on purpose. `gate.yml` runs
  on every push and pull request and publishes nothing. Do not add a branch to `deploy.yml`.

## Out of bounds for this repository

- **Python, MarketLab and data.** No Python, no MarketLab, no data generator, and no regeneration
  of the demo data pack. The pack lives in the hub, and this repository stays Node-only until the
  feature initiative says otherwise.
- **Credentials.** No credential or secret in CI. The repository is public, and nothing it runs
  may need one.
- **Demo content, until the feature initiative is specified.** No city data, scenarios, market
  rules, map layers, geometry, tiles, base map, playback, indicators or export. No visual choice
  either: colour, font, layout, or any page shell beyond the name as plain text. deck.gl and
  zustand are installed and deliberately draw nothing.
- **This file.** `AGENTS.md` is a protected path for every orchestrator Run: a dispatched agent
  that edits it stops the Run. It is updated by a person, or by a local session on the owner's
  behalf.

## Where this repository's decisions live

In the hub, never here:

- the toolchain and its invariants: `initiatives/enlace-city-sim-demo-1-stack-setup/ARCHITECTURE.md`;
- the requirements behind them: that initiative's `PRD.md`;
- the cross-repository invariants: `planning/architecture-spine.md`, by `AD-n` id;
- membership, the three registered commands and the capability: `repos.yaml`.

A change to any of them is an initiative's decision, taken in the hub and inherited here, not a
judgment call inside a story.
