/**
 * Runs the user-facing terms check (scripts/user-terms.ts) over the user docs.
 * Exit 1 on any violation. With file arguments, checks only those files.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { checkUserTerms, isUserPage, USER_TERMS } from './user-terms'

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

const requested = process.argv.slice(2)
const files = (
  requested.length > 0 ? requested.map((f) => path.resolve(f)) : walk(path.resolve('content/docs'))
)
  .map((full) => path.relative(process.cwd(), full))
  .filter(isUserPage)
  .sort()

let total = 0
for (const file of files) {
  const violations = checkUserTerms(readFileSync(file, 'utf8'))
  if (violations.length === 0) continue
  console.log(file)
  for (const v of violations) {
    const instead = USER_TERMS.find((t) => t.term === v.term)?.instead ?? ''
    console.log(`  ${file}:${v.line}  "${v.term}" -> ${instead}\n      ${v.excerpt}`)
  }
  total += violations.length
}
if (total > 0) {
  console.log(`\nUser-terms check failed: ${total} violations in ${files.length} user pages.`)
  process.exit(1)
}
console.log(`User-terms check passed. ${files.length} user pages, no protocol terms.`)
