/**
 * Static redirects for moved pages.
 *
 * docs.sifa.id is a static export (`output: 'export'`), so Next.js redirects do
 * not run. After `next build`, this writes a small HTML page at each old path
 * in `out/` that sends the reader to the new URL: a script that keeps the
 * `#section` of deep links, a meta refresh as the fallback, a canonical link so
 * search engines move their index to the new URL, and a plain link for anyone
 * whose browser ignores both. The map lives in redirects.json.
 *
 * The page's machine endpoints (raw Markdown for llms.txt consumers, the OG
 * card) are static files, not HTML, so they are copied to the old paths
 * instead (see `aliasFiles`).
 */

const SITE = 'https://docs.sifa.id'

export type RedirectMap = Record<string, string>

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** Validate the map: site-relative paths under /docs/ with a trailing slash, no chains. */
export function validateRedirects(map: RedirectMap): string[] {
  const errors: string[] = []
  const pathPattern = /^\/docs\/[a-z0-9/-]+\/$/
  for (const [from, to] of Object.entries(map)) {
    if (!pathPattern.test(from)) errors.push(`invalid source path: ${from}`)
    if (!pathPattern.test(to)) errors.push(`invalid target path: ${to}`)
    if (from === to) errors.push(`redirects to itself: ${from}`)
    if (to in map) errors.push(`chained redirect: ${from} -> ${to} -> ${map[to]}`)
  }
  return errors
}

export function renderRedirectPage(to: string): string {
  const url = escapeHtml(`${SITE}${to}`)
  const path = escapeHtml(to)
  // No noindex: it would contradict the canonical and stop the old URL from
  // passing its ranking on. The script runs before the refresh and keeps the hash.
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<link rel="canonical" href="${url}">
<script>location.replace(${JSON.stringify(to)} + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${path}">
</head>
<body>
<p>This page has moved to <a href="${path}">${url}</a>.</p>
</body>
</html>
`
}

/** /docs/developers/foo/ -> developers/foo (the slug the raw and OG files use). */
function slugOf(path: string): string {
  return path.replace(/^\/docs\//, '').replace(/\/$/, '')
}

/** Static files to copy from the new page to the old path: [copy from, copy to], relative to out/. */
export function aliasFiles(from: string, to: string): Array<[string, string]> {
  const oldSlug = slugOf(from)
  const newSlug = slugOf(to)
  return [
    [`raw/${newSlug}.md`, `raw/${oldSlug}.md`],
    [`og/docs/${newSlug}.png`, `og/docs/${oldSlug}.png`],
  ]
}

/** Output file for a source path: /docs/foo/ -> <outDir>/docs/foo/index.html. */
export function redirectFilePath(outDir: string, from: string): string {
  return `${outDir}${from}index.html`
}
