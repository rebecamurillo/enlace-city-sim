# enlace-city-sim

An interactive, animated demonstration of how Enlace market mechanisms influence urban
logistics: the same delivery day in one city, played under different market rules.

The page publishes to <https://rebecamurillo.github.io/enlace-city-sim/>.

## Status

The toolchain is in place; the demonstration itself is not built yet. The site is a statically
built Astro page with exactly one client-only React island. The island draws nothing: the page
shows the repository's name and no other content, and deck.gl and zustand are installed and
proven to resolve while rendering nothing. Simulation and market results come from MarketLab
(`enlace-marketlab`); the step that turns them into the files the site reads is planned and not
written.

## Running it

Node is pinned in `.nvmrc`, npm is the only package manager, and `package-lock.json` is
committed. From a fresh clone:

```sh
npm ci                           # install exactly the committed lockfile
npx playwright install chromium  # the one browser the end-to-end test needs
npm run gate                     # type check, lint, unit tests, build, end-to-end test
```

`npm run dev` serves the page while you work; `npm run build` writes the static site to `dist/`.
A push or pull request runs the same gate in CI (`.github/workflows/gate.yml`), and a push to
`main` publishes the built page (`.github/workflows/deploy.yml`).

## Where the decisions live

This repository is a member of the Enlace project hub, the project brain, which holds the
product facts, the initiative that specified this toolchain and the decisions that bind this
repository. `AGENTS.md` here states the rules an agent working in this repository follows and
cites those decisions by id.
