import { join } from 'node:path'
import { buildLlmsFull } from '@/lib/llms-full'

export const dynamic = 'force-static'

const DOCS_DIR = join(process.cwd(), 'content', 'docs')

/**
 * Serves /llms-full.txt: every doc page, nested folders included,
 * concatenated as raw Markdown. Lets an LLM ingest the entire site in one
 * request without HTML parsing or per-page roundtrips.
 */
export async function GET() {
  return new Response(await buildLlmsFull(DOCS_DIR), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
