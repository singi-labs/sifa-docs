/**
 * The parts of a fumadocs page-tree node that the corpus order needs.
 */
export interface TreeNode {
  type: string
  url?: string
  index?: TreeNode
  children?: TreeNode[]
}

export interface CorpusSection {
  url: string
  markdown: string
}

/**
 * Page URLs in sidebar order: a folder's index page first, then its
 * children. Each URL appears once.
 */
export function pageUrlsInTreeOrder(nodes: TreeNode[]): string[] {
  const urls: string[] = []
  const seen = new Set<string>()

  function walk(node: TreeNode) {
    if (node.type === 'page' && node.url && !seen.has(node.url)) {
      seen.add(node.url)
      urls.push(node.url)
    }
    if (node.index) walk(node.index)
    for (const child of node.children ?? []) walk(child)
  }

  for (const node of nodes) walk(node)
  return urls
}

/**
 * Builds /llms-full.txt: every doc page concatenated as raw Markdown, each
 * preceded by an HTTP-style preamble with its canonical URL so a reader can
 * split on the URL header reliably.
 */
export function buildLlmsFull(sections: CorpusSection[]): string {
  const blocks: string[] = []
  blocks.push('# Sifa Docs: full corpus\n')
  blocks.push(
    '> Every page on docs.sifa.id concatenated as Markdown, for offline ingestion by LLMs and agents. Each section is preceded by its canonical URL.\n'
  )

  for (const { url, markdown } of sections) {
    blocks.push(`\n---\n\n## ${url}\n\n${markdown.trim()}\n`)
  }

  return blocks.join('')
}
