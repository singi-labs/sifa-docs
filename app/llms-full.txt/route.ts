import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildLlmsFull, pageUrlsInTreeOrder } from '@/lib/llms-full'
import { source } from '@/lib/source'

export const dynamic = 'force-static'

const SITE = 'https://docs.sifa.id'
const DOCS_DIR = join(process.cwd(), 'content', 'docs')

/**
 * Serves /llms-full.txt: every doc page, nested folders included,
 * concatenated as raw Markdown in sidebar order. Lets an LLM ingest the
 * entire site in one request without HTML parsing or per-page roundtrips.
 *
 * URLs and files come from the fumadocs source, the same as llms.txt and
 * the sitemap, so the three always agree.
 */
export async function GET() {
  const tree = source.pageTree
  // Folders the root meta.json does not list (the Developers and SDK tabs)
  // end up in the fallback tree, not in tree.children.
  const order = pageUrlsInTreeOrder([...tree.children, ...(tree.fallback?.children ?? [])])
  const rank = (url: string) => {
    const index = order.indexOf(url)
    return index === -1 ? order.length : index
  }

  const pages = [...source.getPages()].sort(
    (a, b) => rank(a.url) - rank(b.url) || a.url.localeCompare(b.url)
  )
  const sections = await Promise.all(
    pages.map(async (page) => ({
      url: `${SITE}${page.url}`,
      markdown: await readFile(page.absolutePath ?? join(DOCS_DIR, page.path), 'utf8'),
    }))
  )

  return new Response(buildLlmsFull(sections), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
