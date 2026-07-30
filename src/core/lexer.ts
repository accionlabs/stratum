// Tokenizer for the .arch language. Based on the prototype
// (specs/playground/stratum-arch-viewer.html `tokenize`), extended to the full
// v2 grammar.
//
// Strips block then line comments, then emits atomic tokens: whole quoted
// strings, identifiers/keywords, numbers, and single-char punctuation.
// Whitespace is the implicit separator; no newline tokens are emitted because
// statements are keyword-led and lists continue only on commas.
//
// Two additions over the prototype set (which was `{ } [ ] , = . $`), required
// to parse dimensions and policies the prototype skipped:
//   - ':' is a token (the `dimension name : kind` separator).
//   - identifiers may contain internal hyphens, so kebab-case policy rule names
//     (`no-sync-between-entities`) and hyphenated enum values (`at-least-once`,
//     `self-hosted`) stay whole. A bare '-' never appears outside a quoted
//     formula string, so this cannot swallow arithmetic minus.
const TOKEN_RE =
  /"[^"]*"|[A-Za-z_][A-Za-z0-9_-]*|[0-9]+(?:\.[0-9]+)?|[{}[\],=.$:]/g

export function tokenize(src: string): string[] {
  const stripped = src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
  return stripped.match(TOKEN_RE) ?? []
}
