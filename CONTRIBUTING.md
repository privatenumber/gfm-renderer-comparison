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

## Workflow

- `pnpm fetch` — rebuild both ground-truth sets (the GitHub `/markdown` API outputs and the official GFM spec) plus per-renderer metadata. Needs a GitHub token via `gh auth token` or `GITHUB_TOKEN`. Sub-commands: `fetch:github`, `fetch:gfm-spec`, `fetch:meta`.
- `pnpm report` — regenerate the README's tables and stats (via [mdeval](https://github.com/privatenumber/mdeval); the prose is hand-written).
- `pnpm test` — run the [manten](https://github.com/privatenumber/manten) suites. Update snapshots with `MANTEN_UPDATE_SNAPSHOTS=1 pnpm test`.
- `pnpm type-check` — type-check the sources with `tsc` (no emit; Node runs the `.ts` directly).
- `pnpm diffs` — regenerate the per-renderer divergence diffs in `results/diffs/`.
- `pnpm render <file.md> [-r <renderer>]` — preview any renderer's HTML (`--open` for a styled browser preview, `--list` to list renderers).

## Adding a renderer

Drop an adapter into `lib/renderers/adapters/` — the loader discovers it automatically. Configure the engine as close to GitHub as its options allow: all GFM extensions on, raw HTML passed through, soft line breaks (no `<br>`), no smart punctuation.

- **Pure-JS / npm package:** a single file `<name>.ts` that default-exports `defineRenderer({ name, render })`.
- **Rust crate:** a directory `<name>/` with a `Cargo.toml` (a `cdylib` crate), its `Cargo.lock`, a `src/lib.rs` that exports `render` through napi-rs, and an `index.ts` that default-exports `loadNativeAddon({ adapterUrl: import.meta.url, name, crate })` (see `comrak/`). `crate` is the crates.io package whose `Cargo.lock` version the reports show. `pnpm build:native` builds every adapter directory that has a `Cargo.toml`. It passes `--locked`, so the build fails when `Cargo.lock` is missing or out of date: in the adapter directory, run `cargo generate-lockfile` for a new crate, or `cargo update -p <crate>` after changing a dependency version in `Cargo.toml`.
- **C engine:** a directory `<name>/` whose `index.ts` calls `loadNativeAddon` without `crate`, plus a compile step in `scripts/build-native.ts` (see `hoedown/`).

After adding one, run `MANTEN_UPDATE_SNAPSHOTS=1 pnpm test` (record snapshots), then `pnpm fetch:meta` (fetches its repository, release, and last-commit dates for the README; needs a GitHub token), `pnpm report`, and `pnpm diffs` to refresh the generated artifacts.
