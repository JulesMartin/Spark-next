import HeroSection from './HeroSection'
import SocialLinks from './SocialLinks'
import AutomationDemo from './AutomationDemo'
import SearchDemo from './SearchDemo'
import { Bento, MyBoard, Problem, Steps } from './HomeSections'

// Contenu de l'accueil, partagé avec /capture (la pop-up s'ouvre par-dessus).
export default function HomeContent() {
  return (
    <>
      <HeroSection />
      <Problem />
      <SearchDemo />
      <Bento />
      <AutomationDemo />
      <Steps />
      <MyBoard />
      <SocialLinks />
    </>
  )
}
