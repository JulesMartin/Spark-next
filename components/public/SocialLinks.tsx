import { INSTAGRAM_URL, SocialIcon, TIKTOK_URL } from './social-icons'
import { YOUTUBE_URL } from './site-ui'

const SOCIALS = [
  { name: 'Instagram', label: 'jules_api', href: INSTAGRAM_URL, icon: SocialIcon.instagram(30) },
  { name: 'TikTok', label: 'jules_api', href: TIKTOK_URL, icon: SocialIcon.tiktok(28) },
  { name: 'YouTube', label: 'jules_api', href: YOUTUBE_URL, icon: SocialIcon.youtube(32) },
]

export default function SocialLinks() {
  return (
    <ul className="socials" aria-label="Réseaux sociaux">
      {SOCIALS.map(({ name, label, href, icon }) => (
        <li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{icon}<span><b>{name}</b><small>{label}</small></span></a></li>
      ))}
    </ul>
  )
}
