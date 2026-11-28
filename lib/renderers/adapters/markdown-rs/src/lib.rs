use markdown::{to_html_with_options, Options};
use napi_derive::napi;

/// Renders Markdown to HTML with the official markdown-rs crate (wooorm's Rust
/// port of micromark/remark) in GFM mode. `Options::gfm()` enables the GFM
/// extensions and the tagfilter; `allow_dangerous_html` passes raw HTML through
/// as GitHub does (gfm() alone escapes it). Exposed to Node as `render()`.
#[napi]
pub fn render(markdown_text: String) -> String {
    let mut options = Options::gfm();
    options.compile.allow_dangerous_html = true;
    // gfm() never errors for ordinary Markdown; fall back to empty on the rare
    // failure, matching how the JS adapters swallow render errors.
    to_html_with_options(&markdown_text, &options).unwrap_or_default()
}
