import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { aliasFiles, redirectFilePath, renderRedirectPage, validateRedirects } from './redirects'

test('the shipped redirect map is valid', () => {
  const map = JSON.parse(readFileSync('redirects.json', 'utf8'))
  assert.deepEqual(validateRedirects(map), [])
})

test('flags malformed paths, self-redirects and chains', () => {
  const errors = validateRedirects({
    'docs/no-slash': '/docs/a/',
    '/docs/same/': '/docs/same/',
    '/docs/a/': '/docs/b/',
    '/docs/b/': '/docs/c/',
  })
  assert.ok(errors.some((e) => e.startsWith('invalid source path')))
  assert.ok(errors.some((e) => e.startsWith('redirects to itself')))
  assert.ok(errors.some((e) => e.startsWith('chained redirect')))
})

test('renders a page with canonical, hash-keeping script, meta refresh and a fallback link', () => {
  const html = renderRedirectPage('/docs/developers/contributing/')
  assert.doesNotMatch(html, /noindex/)
  assert.match(html, /location\.replace\("\/docs\/developers\/contributing\/" \+ location\.hash\)/)
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/docs\.sifa\.id\/docs\/developers\/contributing\/">/
  )
  assert.match(
    html,
    /<meta http-equiv="refresh" content="0; url=\/docs\/developers\/contributing\/">/
  )
  assert.match(html, /<a href="\/docs\/developers\/contributing\/">/)
})

test('writes each redirect as index.html under the old path', () => {
  assert.equal(redirectFilePath('out', '/docs/contributing/'), 'out/docs/contributing/index.html')
})

test('copies the raw Markdown and OG card to the old slug', () => {
  assert.deepEqual(aliasFiles('/docs/contributing/', '/docs/developers/contributing/'), [
    ['raw/developers/contributing.md', 'raw/contributing.md'],
    ['og/docs/developers/contributing.png', 'og/docs/contributing.png'],
  ])
})
