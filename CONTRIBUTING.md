# Contributing

## Prerequisites

- **Node.js 24+** — the source is TypeScript run directly via Node's native type stripping, so there's no build step for the project itself.
- **pnpm**

- **A C compiler** (`cc`, or set `CC`; Xcode Command Line Tools on macOS): for `hoedown` and `cmark-gfm`.
- **Rust** (`cargo`): for `pulldown-cmark`, `comrak`, and `markdown-rs`.

The native renderers build on macOS and Linux.

## Setup

```sh
pnpm install
```

`cmark-gfm` compiles from vendored C during install (via node-gyp). It is an optional dependency so that `pnpm install` still succeeds without a C compiler, but the comparison needs it: loading the renderers throws until you install a compiler and run `pnpm rebuild cmark-gfm`.

## Native engines

Five renderers bind to compiled engines. Every renderer is required: if one fails to load, loading the renderer list throws an error that names it and the fix, instead of dropping it from the comparison.

| Renderer | Engine | Toolchain | Built by |
| - | - | - | - |
| `pulldown-cmark` | Rust crate | Rust | `pnpm build:native` |
| `comrak` | Rust crate | Rust | `pnpm build:native` |
| `markdown-rs` | Rust crate (`markdown`) | Rust | `pnpm build:native` |
| `hoedown` | C (from the npm package) | C compiler | `pnpm build:native` |
| `cmark-gfm` | C (vendored) | C compiler | `pnpm install` |

`pnpm build:native` compiles a small N-API addon to a gitignored `binding.node` beside each adapter's `index.ts`. `pnpm test`, `report`, `diffs`, `render`, and `fetch:meta` run it first, so the addons always match their sources. Cargo rebuilds only what changed, so a run with no changes takes under a second.

## Commands

- `pnpm generate`: regenerate every artifact that follows from the cases and renderers. It runs `fetch:github`, rebuilds the snapshot file from scratch (`MANTEN_UPDATE_SNAPSHOTS=1 pnpm test`, so snapshots of removed cases go away), then runs `diffs` and `report`. Run it after you add or edit a case or a renderer. It does not benchmark or fetch metadata.
- `pnpm check`: run before you open a PR. It type-checks, runs the tests, checks that the README is current (`mdeval --check`), and regenerates `results/diffs/`. It fails if `README.md`, `results/`, or the test snapshots (`tests/.manten.snap`) have unstaged changes, including files that the tests and the diff regeneration just wrote, or if it adds an untracked file under `results/`. The tests record a missing snapshot instead of failing, so this also catches a new case or renderer whose snapshots were never recorded. Stage your changes first.
- `pnpm bench`: benchmark every renderer and write `results/speed.json`, which the README's speed section reads. Run it on an idle machine (it warns when the load average is high) when a renderer is added, removed, or upgraded. `pnpm report` fails until `speed.json` lists every current renderer at its current version.
- `pnpm fetch:github`: fetch GitHub's `/markdown` API rendering of each case into `corpus/<category>/<id>.html`. It fetches only cases whose `.html` is missing or whose markdown changed since the last fetch, as recorded in `corpus/github-api-hashes.json`. Set `FORCE=1` to refetch all. Needs a GitHub token via `gh auth token` or `GITHUB_TOKEN`.
- `pnpm fetch:meta`: fetch each renderer's repository, release date, and last commit into `results/renderer-metadata.json`. Any failed request (such as a rate limit) fails the run without writing the file.
- `pnpm fetch:gfm-spec`: fetch the official GFM spec examples. `pnpm fetch` runs all three fetch commands.
- `pnpm report`: regenerate the README's tables and stats (via [mdeval](https://github.com/privatenumber/mdeval); the prose is hand-written).
- `pnpm test`: run the [manten](https://github.com/privatenumber/manten) suites. A test fails when a case's markdown no longer matches the hash its GitHub response was fetched for.
- `pnpm type-check`: type-check the sources with `tsc` (no emit; Node runs the `.ts` directly).
- `pnpm diffs`: regenerate the per-renderer divergence diffs in `results/diffs/`.
- `pnpm render <file.md> [-r <renderer>]`: preview any renderer's HTML (`--open` for a styled browser preview, `--list` to list renderers).

## Adding or editing a case

1. Add or edit `corpus/<category>/<id>.md`. The id must be unique across categories.
2. Run `pnpm generate` to fetch GitHub's rendering, record snapshots, and regenerate the diffs and the README.
3. Review the changes to the snapshots, `results/diffs/`, and `README.md`.
4. Stage everything, then run `pnpm check`.

## Adding a renderer

Drop an adapter into `lib/renderers/adapters/` — the loader discovers it automatically. Configure the engine as close to GitHub as its options allow: all GFM extensions on, raw HTML passed through, soft line breaks (no `<br>`), no smart punctuation.

- **Pure-JS / npm package:** a single file `<name>.ts` that default-exports `defineRenderer({ name, render })`.
- **Rust crate:** a directory `<name>/` with a `Cargo.toml` (a `cdylib` crate), its `Cargo.lock`, a `src/lib.rs` that exports `render` through napi-rs, and an `index.ts` that default-exports `loadNativeAddon({ adapterUrl: import.meta.url, name, crate })` (see `comrak/`). `crate` is the crates.io package whose `Cargo.lock` version the reports show. `pnpm build:native` builds every adapter directory that has a `Cargo.toml`. It passes `--locked`, so the build fails when `Cargo.lock` is missing or out of date: in the adapter directory, run `cargo generate-lockfile` for a new crate, or `cargo update -p <crate>` after changing a dependency version in `Cargo.toml`.
- **C engine:** a directory `<name>/` whose `index.ts` calls `loadNativeAddon` without `crate`, plus a compile step in `scripts/build-native.ts` (see `hoedown/`).

After adding one:

1. Run `pnpm fetch:meta` to fetch its repository, release, and last-commit dates for the README.
2. Run `pnpm bench` on an idle machine to add it to `results/speed.json`.
3. Run `pnpm generate` to record its snapshots and regenerate the diffs and the README.
4. Stage everything, then run `pnpm check`.

Upgrading a renderer also needs `pnpm fetch:meta`, `pnpm bench`, and `pnpm generate`. Changing an adapter's options or plugins needs `pnpm bench` and `pnpm generate`.
