// Prise d'appel : la page /reserver affiche le calendrier cal.com. Voir DOCUMENTATION/RDV_CALCOM.md.
export const BOOKING_PATH = '/reserver'
export const CAL_LINK = 'jules-martin-sccvx1/30min'
export const CAL_URL = `https://cal.com/${CAL_LINK}`
export const BOOKING_ORIGIN_KEY = 'rdv_origine'

// Identifiant PostHog d'un RDV : le navigateur le rattache au visiteur (alias), n8n l'utilise pour la suite (annulé, absent…).
export const bookingDistinctId = (uid: string) => `rdv_${uid}`
