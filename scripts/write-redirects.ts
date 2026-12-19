import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  aliasFiles,
  redirectFilePath,
  renderRedirectPage,
  validateRedirects,
  type RedirectMap,
} from './redirects'

const OUT_DIR = 'out'
const map = JSON.parse(readFileSync('redirects.json', 'utf8')) as RedirectMap

const errors = validateRedirects(map)
if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}

function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code
}

for (const [from, to] of Object.entries(map)) {
  const file = redirectFilePath(OUT_DIR, from)
  // A redirect to a page that does not build would send readers to a 404.
  if (!existsSync(redirectFilePath(OUT_DIR, to))) {
    console.error(`redirect target ${to} for ${from} does not exist in ${OUT_DIR}`)
    process.exit(1)
  }
  mkdirSync(dirname(file), { recursive: true })
  // Never overwrite a real page: a source path that still builds is a mistake
  // in the map. The `wx` flag makes the existence check and the write one step.
  try {
    writeFileSync(file, renderRedirectPage(to), { flag: 'wx' })
  } catch (error) {
    if (!isErrno(error, 'EEXIST')) throw error
    console.error(`refusing to overwrite ${file}: ${from} still exists as a page`)
    process.exit(1)
  }
  for (const [source, alias] of aliasFiles(from, to)) {
    mkdirSync(dirname(`${OUT_DIR}/${alias}`), { recursive: true })
    try {
      copyFileSync(`${OUT_DIR}/${source}`, `${OUT_DIR}/${alias}`)
    } catch (error) {
      // Not every page has a raw or OG file; a missing source is fine.
      if (!isErrno(error, 'ENOENT')) throw error
    }
  }
}
console.log(`wrote ${Object.keys(map).length} redirect pages`)
