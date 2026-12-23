/**
 * Keeps the "Fields each collection needs" table on the agents page in sync
 * with the profile record schemas in @singi-labs/sifa-sdk.
 *
 * The table stays plain Markdown on purpose: /llms-full.txt serves raw MDX,
 * and agents are the main readers of this page, so a rendered component
 * would reach them as an empty tag. This test is the drift guard instead.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import * as sdk from '@singi-labs/sifa-sdk'

const PAGE = path.resolve(process.cwd(), 'content/docs/developers/agents-and-other-writers.mdx')

// Collections the SDK has no record schema for yet. The table rows for these
// are checked by hand against sifa-lexicons.
const NO_SDK_SCHEMA = new Set(['location'])

interface FieldSchema {
  safeParse: (value: unknown) => { success: boolean }
}

function tableRows(source: string): Map<string, string[]> {
  const rows = new Map<string, string[]>()
  for (const line of source.split('\n')) {
    const [, collection, cells] = /^\|\s*`id\.sifa\.profile\.(\w+)`\s*\|(.*)\|\s*$/.exec(line) ?? []
    if (!collection || cells === undefined) continue
    const fields = [...cells.matchAll(/`(\w+)`/g)].flatMap(([, field]) => (field ? [field] : []))
    rows.set(collection, fields)
  }
  return rows
}

function sdkRequiredFields(): Map<string, string[]> {
  const out = new Map<string, string[]>()
  for (const [name, value] of Object.entries(sdk)) {
    const [, typeName] = /^Profile(\w+)RecordSchema$/.exec(name) ?? []
    if (!typeName || typeof value !== 'object' || value === null || !('shape' in value)) continue
    const shape = value.shape as Record<string, FieldSchema>
    const collection = typeName.charAt(0).toLowerCase() + typeName.slice(1)
    const required = Object.entries(shape)
      .filter(([, field]) => !field.safeParse(undefined).success)
      .map(([field]) => field)
    out.set(collection, required)
  }
  return out
}

const rows = tableRows(readFileSync(PAGE, 'utf8'))
const schemas = sdkRequiredFields()

test('the page has a table row for every profile record schema in the SDK', () => {
  const missing = [...schemas.keys()].filter((collection) => !rows.has(collection))
  assert.deepEqual(missing, [])
})

test('each table row lists the same required fields as the SDK schema', () => {
  for (const [collection, fields] of rows) {
    const required = schemas.get(collection)
    if (!required) continue
    assert.deepEqual([...fields].sort(), [...required].sort(), `id.sifa.profile.${collection}`)
  }
})

test('rows without an SDK schema are only the known exceptions', () => {
  const unchecked = [...rows.keys()].filter((collection) => !schemas.has(collection))
  assert.deepEqual(unchecked.sort(), [...NO_SDK_SCHEMA].sort())
})
