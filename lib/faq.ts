// FAQ d'un article : la section « ## Questions fréquentes » écrite par scripts/blog-auto (une question par titre ###).
// Sert au bloc FAQPage du JSON-LD : les moteurs de réponse (ChatGPT, Perplexity, AI Overviews) lisent ces paires telles quelles.

export interface FaqItem {
  question: string
  answer: string
}

// Texte brut : sans **gras**, `code` ni [lien](adresse).
export const plainText = (s: string) =>
  s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\s+/g, ' ').trim()

export function extractFaq(body?: string): FaqItem[] {
  if (!body) return []
  const lines = body.split('\n')
  const start = lines.findIndex((l) => /^##\s+(Questions fréquentes|FAQ)\b/i.test(l.trim()))
  if (start < 0) return []
  const out: FaqItem[] = []
  let current: { question: string; answer: string[] } | null = null
  const push = () => {
    const answer = current ? plainText(current.answer.join(' ')) : ''
    if (current && answer) out.push({ question: plainText(current.question), answer })
  }
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim()
    if (/^##\s/.test(line)) break
    const q = line.match(/^###\s+(.+)/)
    if (q) {
      push()
      current = { question: q[1], answer: [] }
    } else if (current && line) {
      current.answer.push(line.replace(/^(?:[-*]|\d+\.)\s+/, ''))
    }
  }
  push()
  return out.length >= 2 ? out : []
}
