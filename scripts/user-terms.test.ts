import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkUserTerms, isUserPage } from './user-terms'

test('flags protocol terms in prose', () => {
  const found = checkUserTerms('Your data lives on your PDS.\nSign in with your Bluesky account.\n')
  assert.deepEqual(
    found.map((v) => [v.line, v.term]),
    [
      [1, 'PDS'],
      [2, 'Bluesky account'],
    ]
  )
})

test('ignores code, inline code and URLs', () => {
  const source = [
    'Run `goat account migrate` and open [the page](https://example.com/atproto).',
    '```bash',
    'curl https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=alice.com',
    '```',
  ].join('\n')
  assert.deepEqual(checkUserTerms(source), [])
})

test('does not flag the everyday word "did"', () => {
  assert.deepEqual(checkUserTerms('That did not work.'), [])
})

test('honours a terms-allow comment with a reason on the line or the line above', () => {
  const source = [
    '{/* terms-allow: quoted Bluesky settings label */}',
    'In Bluesky, open Settings, Account, Handle.',
  ].join('\n')
  assert.deepEqual(checkUserTerms(source), [])
})

test('ignores a terms-allow comment without a reason', () => {
  const source = '{/* terms-allow: */} Open your handle settings.'
  assert.equal(checkUserTerms(source).length, 1)
})

test('scopes the check to user pages', () => {
  assert.equal(isUserPage('content/docs/create-account.mdx'), true)
  assert.equal(isUserPage('content/docs/developers/contributing.mdx'), false)
  assert.equal(isUserPage('content/docs/sdk/concepts.mdx'), false)
  assert.equal(isUserPage('content/docs/what-is-the-atmosphere.mdx'), false)
  assert.equal(isUserPage('content/docs/meta.json'), false)
})

test('ignores the text of links into the developer docs and the SDK reference', () => {
  const source =
    'See [Lexicons and integrations](/docs/developers/lexicons-and-integrations) and [SDK concepts](/docs/sdk/concepts).'
  assert.deepEqual(checkUserTerms(source), [])
})

test('still flags terms in the text of other links', () => {
  assert.equal(checkUserTerms('Read [your PDS settings](/docs/privacy-and-data).').length, 1)
})
