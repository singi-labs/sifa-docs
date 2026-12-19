/**
 * Static redirects for moved pages.
 *
 * docs.sifa.id is a static export (`output: 'export'`), so Next.js redirects do
 * not run. After `next build`, this writes a small HTML page at each old path
 * in `out/` that sends the reader to the new URL: a meta refresh, a canonical
 * link so search engines move their index, `noindex`, and a plain link for
 * anyone whose browser ignores the refresh. The map lives in redirects.json.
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
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${path}">
</head>
<body>
<p>This page has moved to <a href="${path}">${url}</a>.</p>
</body>
</html>
`
}

/** Output file for a source path: /docs/foo/ -> <outDir>/docs/foo/index.html. */
export function redirectFilePath(outDir: string, from: string): string {
  return `${outDir}${from}index.html`
}
