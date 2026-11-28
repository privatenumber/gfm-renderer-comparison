# gfm-renderer-comparison

Decisions about how this project reports its results.

- [scoring.md](./scoring.md): how `compare()` scores a renderer and which GFM spec examples count, with the effect of each rule on the published numbers.
- [corpus.md](./corpus.md): how corpus cases are organized, and the known cases where GitHub's output differs from other reference parsers.
- [url-attributes.md](./url-attributes.md): why URL attributes are compared as literal strings, without URL normalization.
- [source-positions.md](./source-positions.md): why this project does not measure source positions.
- [speed.md](./speed.md): why `pnpm bench` is separate from the README build, the measured run-to-run noise, and the 5% rule that groups the fastest and slowest renderers.
- [ground-truth.md](./ground-truth.md): which GitHub rendering the API set measures, and why renderers keep soft line breaks.
- [adapter-options.md](./adapter-options.md): how each adapter's options were chosen, including options measured and rejected.
- [readme-charts.md](./readme-charts.md): how the README shows each chart in the reader's GitHub theme, and why `<picture>` and image-URL fragments don't work.
