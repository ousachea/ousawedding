export type Locale = 'km' | 'en'
export type Localized = Record<Locale, string>

export type GuestSide = 'bride' | 'groom' | 'both'
// A guest invited with their wife or husband: 'wife', 'husband', the spouse's name ('MrsChanSophea'), or '' = on their own
export type Spouse = string
export type AdminRole = 'owner' | 'editor'
export type Motif = 'lotus' | 'kbach' | 'none'
export type EnvelopeVariant = 'wax' | 'ribbon' | 'stamp'
export type WeddingStyle = 'classic' | 'floral' | 'ruby' | 'emerald' | 'modern' | 'olive'
export type TextBlock = 'story' | 'thanks' | 'apology'
export type EventIcon = 'calendar' | 'rings' | 'lotus' | 'incense' | 'knot' | 'scissors' | 'gift' | 'food' | 'guests' | 'music' | 'heart' | 'camera' | 'dress' | 'clock'

export interface ThemeConfig {
  background: string
  accent: string
  secondary: string
  tertiary: string
  text: string
  headingFont: 'serif' | 'sans'
  motif: Motif
  // Page design; missing on weddings saved before styles existed (= classic)
  style?: WeddingStyle
  // Display fonts for each language (one of FONTS_EN / FONTS_KM); missing or '' = the default
  fontEn?: string
  fontKm?: string
  // A design per part of the invitation (one of ELEMENT_VARIANTS); missing or '' = the style's own
  variants?: { envelope?: EnvelopeVariant | '' }
}

export interface GiftQr {
  id: string
  // Account holder shown under the code, e.g. "Ousa"
  name: string
  // Bank or app, e.g. "ABA"
  bank: string
  // Uploaded KHQR image
  image: string
}

export interface Wedding {
  id: string
  slug: string
  isSample?: boolean
  // parents1/parents2: each partner's parents, one per line, e.g. "Mr ... & Mrs ..."
  names: Record<Locale, { partner1: string, partner2: string, parents1: string, parents2: string }>
  monogram: string
  // Local date-time in `timezone`, e.g. "2027-02-14T16:00"
  date: string
  timezone: string
  content: Record<Locale, { message: string, dressCode: string, instructions: string, story: string, thanks: string, apology: string }>
  coverImage: string
  // Each partner's portrait; missing on weddings saved before it existed
  partnerPhotos?: { partner1: string, partner2: string }
  // Point of each portrait kept in view when it is cropped, as CSS object-position; missing = centre
  partnerPositions?: { partner1: string, partner2: string }
  // How far each portrait is zoomed in, 1 to 3; missing = 1
  partnerZooms?: { partner1: number, partner2: number }
  // Point of the cover photo kept in view when it is cropped, as CSS object-position ("50% 20%"); missing = centre
  coverPosition?: string
  theme: ThemeConfig
  defaultLocale: Locale
  rsvp: {
    // Local date-time in `timezone`; the RSVP button shows until this moment
    deadline: string
    // Where guests reply, e.g. a Google Form; empty hides the button
    formUrl: string
  }
  // showcase: the couple agreed to appear on the business home page
  privacy: { allowIndexing: boolean, showcase?: boolean }
  // Page order of the text blocks; missing on weddings saved before it existed
  textOrder?: TextBlock[]
  musicUrl: string
  contact: { name: string, phone: string, email: string }
  // KHQR codes guests can scan to send a gift (bank transfer); missing on weddings saved before it existed
  gifts?: GiftQr[]
  // The main venue, shown on a map near the end of the page; missing on weddings saved before it existed.
  // `mapUrl` is a Google Maps link for the Directions button; the map itself is found from it or from the address.
  location?: { venue: Localized, address: Localized, mapUrl: string }
  // The couple's Telegram chat for reply and "opened" alerts; empty sends them to the site owner (TELEGRAM_CHAT_ID).
  // Never sent to guests' browsers.
  telegramChatId?: string
  share: Record<Locale, { title: string, description: string }>
  // Link-preview image: `cover` cropped to 1200×630 around `position` (object-position). Used only while the
  // cover photo is still `cover`; otherwise previews show the whole cover. Set by the share-image upload.
  shareImage?: { url: string, cover: string, position: string }
  createdAt: string
  updatedAt: string
}

export interface WeddingEvent {
  id: string
  weddingId: string
  title: Localized
  description: Localized
  venue: Localized
  address: Localized
  // Local date-times in the wedding's timezone
  start: string
  end: string
  mapUrl: string
  imageUrl: string
  // Missing on events saved before icons existed
  icon?: EventIcon
  order: number
  createdAt: string
  updatedAt: string
}

export interface Guest {
  id: string
  weddingId: string
  name: string
  side: GuestSide
  group: string
  householdId: string
  maxAttendees: number
  // Missing on guests saved before this existed (= on their own)
  spouse?: Spouse
  phone: string
  email: string
  notes: string
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface GalleryImage {
  id: string
  weddingId: string
  storagePath: string
  thumbPath: string
  url: string
  thumbUrl: string
  width: number
  height: number
  caption: Localized
  alt: Localized
  order: number
  visible: boolean
  createdAt: string
  updatedAt: string
}

export interface Admin {
  id: string
  email: string
  name: string
  role: AdminRole
  // '*' grants access to every wedding
  weddingIds: string[]
}

/** What the public invitation page receives: no guest data. */
/** The business page at the site root (content/site.json) */
/** A couple shown on the business home page (see server/api/public/showcase.get.ts) */
export interface ShowcaseWedding {
  slug: string
  names: Record<Locale, string>
  date: Record<Locale, string>
  image: string
  imagePosition: string
  accent: string
}

export interface SiteInfo {
  name: string
  tagline: Record<Locale, string>
  about: Record<Locale, string>
  phone: string
  telegram: string
  facebook: string
  email: string
  // The price table: the base price, and each feature either included (null) or an add-on with its price.
  // An empty base price hides the table.
  pricing: { base: Money, addons: Partial<Record<HomeFeature, Money | null>> }
}

/** A price in US dollars and riel; either may be empty */
export interface Money { usd: number | null, khr: number | null }

export interface PublicWedding {
  wedding: Omit<Wedding, 'createdAt' | 'updatedAt' | 'contact' | 'telegramChatId'> & {
    contact: Wedding['contact']
  }
  dateUtc: string
  deadlineUtc: string
  deadlinePassed: boolean
  display: Record<Locale, { date: string, time: string, deadline: string }>
  events: Array<WeddingEvent & {
    startUtc: string
    endUtc: string
    display: Record<Locale, { date: string, time: string }>
  }>
  gallery: Array<Pick<GalleryImage, 'id' | 'url' | 'thumbUrl' | 'width' | 'height' | 'caption' | 'alt'>>
}
