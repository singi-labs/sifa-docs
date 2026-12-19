import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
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

for (const [from, to] of Object.entries(map)) {
  const file = redirectFilePath(OUT_DIR, from)
  // Never overwrite a real page: a source path that still builds is a mistake in the map.
  if (existsSync(file)) {
    console.error(`refusing to overwrite ${file}: ${from} still exists as a page`)
    process.exit(1)
  }
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, renderRedirectPage(to))
}
console.log(`wrote ${Object.keys(map).length} redirect pages`)
