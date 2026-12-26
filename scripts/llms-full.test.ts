import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { buildLlmsFull, pageUrlsInTreeOrder } from '../lib/llms-full'

const SITE = 'https://docs.sifa.id'

test('orders page URLs as the sidebar does, folder index first', () => {
  const urls = pageUrlsInTreeOrder([
    { type: 'page', url: '/docs' },
    {
      type: 'folder',
      index: { type: 'page', url: '/docs/developers' },
      children: [
        { type: 'page', url: '/docs/developers/b' },
        { type: 'separator' },
        { type: 'page', url: '/docs/developers/a' },
      ],
    },
    { type: 'page', url: '/docs/a' },
  ])
  assert.deepEqual(urls, [
    '/docs',
    '/docs/developers',
    '/docs/developers/b',
    '/docs/developers/a',
    '/docs/a',
  ])
})

test('lists a page once, even when the tree repeats it', () => {
  const urls = pageUrlsInTreeOrder([
    {
      type: 'folder',
      index: { type: 'page', url: '/docs/sdk' },
      children: [{ type: 'page', url: '/docs/sdk' }],
    },
  ])
  assert.deepEqual(urls, ['/docs/sdk'])
})

test('puts each page under its URL header, in the given order', () => {
  const corpus = buildLlmsFull([
    { url: `${SITE}/docs/b`, markdown: '\n# B\n\nBody b.\n' },
    { url: `${SITE}/docs/a`, markdown: '# A' },
  ])
  assert.ok(corpus.startsWith('# Sifa Docs: full corpus\n'))
  const b = corpus.indexOf(`\n## ${SITE}/docs/b\n\n# B\n\nBody b.\n`)
  const a = corpus.indexOf(`\n## ${SITE}/docs/a\n\n# A\n`)
  assert.ok(b > 0 && a > b)
})

// Runs against the static export, so it needs `pnpm build` first. CI builds
// before it runs the tests.
test('the built llms-full.txt has a section for every page in the sitemap', () => {
  assert.ok(existsSync('out/llms-full.txt'), 'out/llms-full.txt is missing: run pnpm build first')
  const corpus = readFileSync('out/llms-full.txt', 'utf8')
  const sitemapUrls = [...readFileSync('out/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, url]) => url)
    .filter((url): url is string => url !== undefined && url !== SITE)
  assert.ok(sitemapUrls.some((url) => url.includes('/docs/developers/')))
  const missing = sitemapUrls.filter((url) => !corpus.includes(`\n## ${url}\n`))
  assert.deepEqual(missing, [])
})
