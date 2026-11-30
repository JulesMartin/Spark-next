import type { CSSProperties, ReactNode } from 'react'

// Logos des outils : fichiers SVG dans /public/logos. [fichier, nom, fond de la tuile, logo passé en blanc ?] ; un fond sans « blanc » = logo plein cadre
const LOGOS = {
  mail: ['gmail', 'Gmail'], cal: ['gcal', 'Google Agenda'], bill: ['stripe', 'Stripe', '#635bff', true], quick: ['quickbooks', 'QuickBooks'],
  people: ['hubspot', 'HubSpot', '#ff7a59', true], bolt: ['n8n', 'n8n', '#ea4b71', true], chart: ['analytics', 'Google Analytics'],
  form: ['typeform', 'Typeform'], site: ['wordpress', 'WordPress'], phone: ['whatsapp', 'WhatsApp'],
  claude: ['claude', 'Claude', '#d97757', true], openai: ['openai', 'ChatGPT', '#111', true], notion: ['notion', 'Notion'], slack: ['slack', 'Slack'],
  linkedin: ['linkedin', 'LinkedIn', '#fff'], airtable: ['airtable', 'Airtable'], sheets: ['sheets', 'Google Sheets'], gdrive: ['gdrive', 'Google Drive'],
  meet: ['meet', 'Google Meet'], zapier: ['zapier', 'Zapier', '#fff'], messenger: ['messenger', 'Messenger'],
  instagram: ['instagram', 'Instagram', 'linear-gradient(45deg,#fdc468,#fa3e5b 45%,#c32aa3 70%,#4c5fd7)', true],
} satisfies Record<string, [string, string, string?, boolean?]>

export type LogoName = keyof typeof LOGOS
export type IconName = LogoName | 'lock'

export const logoLabel = (name: LogoName) => LOGOS[name][1]

// Logo nu, sans tuile.
export function Logo({ name }: { name: LogoName }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/logos/${LOGOS[name][0]}.svg`} alt="" width={24} height={24} style={{ objectFit: 'contain' }} />
}

// Logo dans une tuile d'application.
export function App({ name, style }: { name: IconName; style?: CSSProperties }) {
  if (name === 'lock') return <span className="app" style={{ '--c': '#2b2b2b', ...style } as CSSProperties} aria-hidden="true"><Glyph name="lock" /></span>
  const [, , bg, white] = LOGOS[name] as [string, string, string?, boolean?]
  return <span className={`app${bg ? '' : ' lt'}${white ? ' wh' : ''}${bg && !white ? ' full' : ''}`} style={{ '--c': bg ?? '#fff', ...style } as CSSProperties} aria-hidden="true"><Logo name={name} /></span>
}

// Deux pictos d'interface (recherche, cadenas) : ce ne sont pas des outils.
const P: Record<'search' | 'lock', ReactNode> = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="3" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
}
export function Glyph({ name }: { name: 'search' | 'lock' }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>
}
