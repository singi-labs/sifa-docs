import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { redirectFilePath, renderRedirectPage, validateRedirects } from './redirects'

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

test('renders a noindex page with canonical, meta refresh and a fallback link', () => {
  const html = renderRedirectPage('/docs/developers/contributing/')
  assert.match(html, /<meta name="robots" content="noindex">/)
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
