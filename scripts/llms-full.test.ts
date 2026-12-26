import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { buildLlmsFull, docUrl, listDocFiles } from '../lib/llms-full'

const DOCS_DIR = join(process.cwd(), 'content', 'docs')

test('maps doc file paths to their canonical URLs', () => {
  assert.equal(docUrl('index.mdx'), 'https://docs.sifa.id')
  assert.equal(docUrl('activity-feed.mdx'), 'https://docs.sifa.id/docs/activity-feed')
  assert.equal(docUrl('developers/index.mdx'), 'https://docs.sifa.id/docs/developers')
  assert.equal(
    docUrl('developers/agents-and-other-writers.mdx'),
    'https://docs.sifa.id/docs/developers/agents-and-other-writers'
  )
  assert.equal(docUrl('sdk/reference/colors.mdx'), 'https://docs.sifa.id/docs/sdk/reference/colors')
})

test('lists pages in nested folders, not only the top level', async () => {
  const files = await listDocFiles(DOCS_DIR)
  assert.ok(files.includes('activity-feed.mdx'))
  assert.ok(files.includes('developers/agents-and-other-writers.mdx'))
  assert.ok(files.some((file) => file.startsWith('sdk/reference/')))
  assert.ok(files.every((file) => file.endsWith('.mdx')))
})

test('the corpus has a section for every page', async () => {
  const corpus = await buildLlmsFull(DOCS_DIR)
  const files = await listDocFiles(DOCS_DIR)
  for (const file of files) {
    assert.ok(corpus.includes(`\n## ${docUrl(file)}\n`), file)
  }
})
