import { redirect } from 'next/navigation'
import { BOOKING_URL } from '@/components/public/site-ui'

// Les formulaires Tally sont retirés : les anciens liens /reserver?type=… mènent directement à la prise d'appel.
export default function ReserverPage() {
  redirect(BOOKING_URL)
}
