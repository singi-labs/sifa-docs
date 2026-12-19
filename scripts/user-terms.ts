/**
 * User-facing terms check for the user docs (content/docs, minus developers/ and sdk/).
 *
 * Rule: Singi Labs voice guide, "User-facing terms" (2026-12-18). User pages
 * use plain terms: the network is "the Atmosphere", the sign-in identity an
 * "Atmosphere account", the PDS a "provider", the account name a "username",
 * a DID an "account ID". One page explains the protocol: EXPLAINER_PAGE.
 * Developer docs and the SDK reference use full technical terms.
 *
 * Prose only: code, inline code, URLs and JSX syntax are masked first with the
 * same masking the STE check uses. Escape hatch for a quoted third-party label,
 * e.g. a Bluesky settings path: `{/* terms-allow: short reason *\/}` on the
 * line or the line above. A reason is required.
 */
import { maskNonProse } from './ste'

export const EXPLAINER_PAGE = 'what-is-the-atmosphere.mdx'

export interface TermViolation {
  line: number
  term: string
  excerpt: string
}

export const USER_TERMS: ReadonlyArray<{ term: string; pattern: RegExp; instead: string }> = [
  { term: 'AT Protocol', pattern: /\bAT ?Proto(?:col)?\b/g, instead: 'the Atmosphere, or drop it' },
  { term: 'atproto', pattern: /\batproto\b/gi, instead: 'the Atmosphere' },
  { term: 'PDS', pattern: /\bPDS(?:es)?\b/g, instead: 'provider' },
  { term: 'data server', pattern: /\b(?:personal )?data servers?\b/gi, instead: 'provider' },
  { term: 'DID', pattern: /\bDIDs?\b/g, instead: 'account ID' },
  { term: 'AppView', pattern: /\bAppViews?\b/g, instead: 'leave it out, or "Sifa"' },
  { term: 'firehose', pattern: /\bfirehose\b/gi, instead: 'leave it out' },
  { term: 'relay', pattern: /\brelays?\b/gi, instead: 'leave it out' },
  { term: 'lexicon', pattern: /\blexicons?\b/gi, instead: 'data format' },
  { term: 'XRPC', pattern: /\bXRPC\b/gi, instead: 'leave it out' },
  { term: 'decentralized', pattern: /\bdecentrali[sz]ed\b/gi, instead: 'open, portable' },
  { term: 'federated', pattern: /\bfederat(?:ed|ion)\b/gi, instead: 'open network' },
  {
    term: 'migrate',
    pattern: /\bmigrat(?:e|es|ed|ing|ion|ions)\b/gi,
    instead: 'move your account',
  },
  {
    term: 'Bluesky account',
    pattern: /\bBluesky accounts?\b/gi,
    instead: 'Atmosphere account, or Bluesky profile',
  },
  { term: 'handle', pattern: /\bhandles?\b/gi, instead: 'username' },
]

const ALLOW = /\{\s*\/\*\s*terms-allow:\s*\S.*?\*\/\s*\}/

// Link text that names a developer or SDK page is that page's title, so it may
// use technical terms: a user page can point to the developer docs.
const TECHNICAL_LINK = /\[([^\]]*)\]\(\/docs\/(?:developers|sdk)\/[^)]*\)/g

function maskTechnicalLinkText(masked: string, raw: string): string {
  const chars = [...masked]
  for (const match of raw.matchAll(TECHNICAL_LINK)) {
    const start = (match.index ?? 0) + 1
    for (let i = start; i < start + (match[1]?.length ?? 0); i += 1) chars[i] = ' '
  }
  return chars.join('')
}

export function checkUserTerms(source: string): TermViolation[] {
  const masked = maskNonProse(source).split('\n')
  const raw = source.split('\n')
  const out: TermViolation[] = []
  masked.forEach((line, index) => {
    if (ALLOW.test(raw[index] ?? '') || ALLOW.test(raw[index - 1] ?? '')) return
    const prose = maskTechnicalLinkText(line, raw[index] ?? '')
    for (const { term, pattern } of USER_TERMS) {
      pattern.lastIndex = 0
      const match = pattern.exec(prose)
      if (!match) continue
      const start = Math.max(0, match.index - 40)
      out.push({
        line: index + 1,
        term,
        excerpt: (raw[index] ?? '').slice(start, start + 100).trim(),
      })
    }
  })
  return out
}

/** User pages: content/docs/*.mdx and subfolders, except developers/, sdk/ and the explainer page. */
export function isUserPage(relativePath: string): boolean {
  const p = relativePath.replace(/\\/g, '/')
  if (!p.startsWith('content/docs/') || !p.endsWith('.mdx')) return false
  if (p.startsWith('content/docs/developers/') || p.startsWith('content/docs/sdk/')) return false
  return p !== `content/docs/${EXPLAINER_PAGE}`
}
