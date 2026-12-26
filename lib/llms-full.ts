import { readFile, readdir } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

const SITE = 'https://docs.sifa.id'

/**
 * Canonical URL for a doc file, given its path relative to content/docs.
 * The root index is the site itself; a folder index is the folder URL.
 */
export function docUrl(file: string): string {
  const slug = file
    .replace(/\.mdx$/, '')
    .replace(/(^|\/)index$/, '')
    .replace(/\/$/, '')
  return slug ? `${SITE}/docs/${slug}` : SITE
}

/**
 * Every .mdx file under `dir`, recursively, as sorted POSIX-style paths
 * relative to `dir`.
 */
export async function listDocFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.mdx'))
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'))
    .sort()
}

/**
 * Builds /llms-full.txt: every doc page concatenated as raw Markdown, each
 * preceded by an HTTP-style preamble with its canonical URL so a reader can
 * split on the URL header reliably.
 */
export async function buildLlmsFull(dir: string): Promise<string> {
  const blocks: string[] = []
  blocks.push('# Sifa Docs: full corpus\n')
  blocks.push(
    '> Every page on docs.sifa.id concatenated as Markdown, for offline ingestion by LLMs and agents. Each section is preceded by its canonical URL.\n'
  )

  for (const file of await listDocFiles(dir)) {
    const raw = await readFile(join(dir, file), 'utf8')
    blocks.push(`\n---\n\n## ${docUrl(file)}\n\n${raw.trim()}\n`)
  }

  return blocks.join('')
}
