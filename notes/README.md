# Engineering research notes

Tracked maintainer references for the tools and contracts that shape gfm-renderer-comparison.

## Ownership

Each upstream folder owns that tool's behavior, implementation, configuration, and version boundaries. The gfm-renderer-comparison folder owns project policy, integration, and cross-tool synthesis, and links to upstream evidence.

## Index

| Folder | Owns |
| --- | --- |
| [md4x/](./md4x/README.md) | md4x's behavior, adapter configuration, and how it differs from md4w |
| [gfm-renderer-comparison/](./gfm-renderer-comparison/README.md) | Project policy, integration, and cross-tool synthesis |

## Evidence

Cite upstream facts beside the claim using primary sources accessible to the intended readers, preferably pinned releases or commits. Ground project behavior in repository source or tests, and label decisions with their rationale. Distinguish documented and observed behavior from inference. Keep executable contracts in the test suite.

## Maintenance

When upstream evidence changes, update the notes and identify affected project decisions and tests. Make implementation or packaging changes only when they are within the requested scope.
