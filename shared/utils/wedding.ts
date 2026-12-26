import type { EnvelopeVariant, Spouse, ThemeConfig, WeddingStyle } from '../types/wedding.ts'

/** The most people one reply can bring, the guest included */
export const MAX_GUESTS = 4

/** The invitation's free-text blocks, in their default page order. */
export const TEXT_BLOCKS = ['story', 'thanks', 'apology'] as const

/** Icons a schedule item can use (all drawn in WeddingIcon). */
export const EVENT_ICONS = ['calendar', 'rings', 'lotus', 'incense', 'knot', 'scissors', 'gift', 'food', 'guests', 'music', 'heart', 'camera', 'dress', 'clock'] as const satisfies readonly EventIcon[]

/** Display fonts the couple can pick from Google Fonts; '' keeps the default (Cormorant Garamond / Noto Serif Khmer). */
export const FONTS_EN = ['Playfair Display', 'Cinzel', 'Lora', 'EB Garamond', 'Great Vibes', 'Dancing Script', 'Parisienne', 'Montserrat'] as const
export const FONTS_KM = ['Moul', 'Battambang', 'Bayon', 'Koulen', 'Dangrek', 'Hanuman', 'Kantumruy Pro', 'Angkor', 'Fasthand', 'Siemreap', 'Noto Sans Khmer'] as const

/** Google Fonts stylesheet for the given families. shortcut: regular weight only (some fonts have no others); bold is synthesised. */
export const fontsHref = (families: readonly string[]) =>
  `https://fonts.googleapis.com/css2?${families.map(f => `family=${f.replace(/ /g, '+')}`).join('&')}&display=swap`

/** A guest's personal invitation link: the live site address plus their name (and spouse), which the envelope shows. */
export function inviteLink(wedding: { slug: string }, guestName: string, siteUrl = '', locale: 'km' | 'en' = 'en', spouse: Spouse = '') {
  const prefix = locale === 'km' ? '/km' : ''
  // Trailing slash: the static host serves the page there directly, without a redirect first
  return `${siteUrl.replace(/\/$/, '')}${prefix}/${wedding.slug}/?to=${encodeURIComponent(guestName)}${spouse ? `&with=${encodeURIComponent(spouse)}` : ''}`
}

const SPOUSE_WORDS = { en: { wife: 'and wife', husband: 'and husband' }, km: { wife: 'និងភរិយា', husband: 'និងស្វាមី' } }
const UNCLE = { en: 'Uncle', km: 'ពូ' }
const AUNTIE = { en: 'Auntie', km: 'មីង' }
/**
 * A guest's name as the envelope addresses them: "Sok Dara and wife", "សុខ ដារ៉ា និងភរិយា", or with the
 * spouse's own name (written like a link's name): "Mr. Sok Dara & Mrs. Chan Sophea", "លោក សុខ ដារ៉ា និងលោកស្រី ចាន់ សុភា".
 */
export function withSpouse(name: string, spouse: Spouse | undefined, locale: 'km' | 'en') {
  if (!spouse) return name
  if (spouse === 'wife' || spouse === 'husband') {
    // An uncle comes with an auntie, not "and wife" (and an auntie with an uncle)
    const [self, other] = spouse === 'wife' ? [UNCLE, AUNTIE] : [AUNTIE, UNCLE]
    if (name.startsWith(`${self[locale]} `)) return locale === 'km' ? `${name} និង${other.km}` : `${name} & ${other.en}`
    return `${name} ${SPOUSE_WORDS[locale][spouse]}`
  }
  const other = guestNameFromLink(spouse, locale)
  return locale === 'km' ? `${name} និង${other}` : `${name} & ${other}`
}
/** The site's own 1200×630 link-preview card (public/og-default.jpg), for pages with no photo Facebook can show */
export const OG_DEFAULT_IMAGE = '/og-default.jpg'

/**
 * The invitation styles, each with a live sample at /demo-<key>. dot: the style's main colour;
 * bar/ink: the colour of the invitation's top bar and its text, so a phone's status bar can match.
 */
export const INVITE_STYLES = [
  { key: 'classic', dot: '#5B2A86', bar: '#F5F0F6', ink: '#2A1F33' },
  { key: 'floral', dot: '#9F86C9', bar: '#F7F5F2', ink: '#3A3242' },
  { key: 'ruby', dot: '#8B0F1A', bar: '#8B0F1A', ink: '#FFF3E6' },
  { key: 'emerald', dot: '#0E5A43', bar: '#F4F0E6', ink: '#1E2B26' },
  { key: 'modern', dot: '#1E1E1E', bar: '#F8F7F4', ink: '#2B2B2B' },
  { key: 'olive', dot: '#5E6B34', bar: '#F6F4E9', ink: '#2C2E20' },
] as const
export const DEFAULT_THEME: ThemeConfig = { background: '#F5F0F6', accent: '#C9A24A', secondary: '#5B2A86', tertiary: '#2D1640', text: '#2A1F33', headingFont: 'serif', motif: 'lotus', style: 'classic' }
/** Each style's own colours (the admin applies them on choosing a style; the builder mixes them with any style) */
export const STYLE_THEMES: Record<WeddingStyle, ThemeConfig> = {
  classic: DEFAULT_THEME,
  floral: { background: '#F7F5F2', accent: '#9F86C9', secondary: '#7D5BAA', tertiary: '#5A4675', text: '#3A3242', headingFont: 'serif', motif: 'none', style: 'floral' },
  ruby: { background: '#8B0F1A', accent: '#C8364A', secondary: '#8B0F1A', tertiary: '#8B0F1A', text: '#2E1A1C', headingFont: 'serif', motif: 'none', style: 'ruby' },
  emerald: { background: '#F4F0E6', accent: '#C2A14D', secondary: '#0E5A43', tertiary: '#083B2C', text: '#1E2B26', headingFont: 'serif', motif: 'kbach', style: 'emerald' },
  modern: { background: '#F8F7F4', accent: '#A88B5E', secondary: '#1E1E1E', tertiary: '#111111', text: '#2B2B2B', headingFont: 'sans', motif: 'none', style: 'modern' },
  olive: { background: '#F6F4E9', accent: '#A9A15C', secondary: '#5E6B34', tertiary: '#3B4420', text: '#2C2E20', headingFont: 'serif', motif: 'none', style: 'olive' },
}
/** Designs a part of the invitation can have besides its style's own; the admin's Elements page slides through them */
export const ELEMENT_VARIANTS = { envelope: ['wax', 'ribbon', 'stamp'] } as const satisfies { envelope: readonly EnvelopeVariant[] }

/** The features on the home page, in order; each is in the base price or a priced add-on */
export const HOME_FEATURES = ['envelope', 'languages', 'schedule', 'gallery', 'music', 'replies', 'gift'] as const
export type HomeFeature = typeof HOME_FEATURES[number]

/** The titles a personal link can start with, as a link writes them ('' = no title) */
export const GUEST_TITLES = ['Mr', 'Mrs', 'MrAndMrs', 'Ms', 'Miss', 'Dr', 'HE', 'HEAndLokChumteav', 'LokChumteav', 'Oknha', 'OknhaAndLokChumteav', 'Samdech', 'LokKru', 'NeakKru', 'Uncle', 'Auntie', ''] as const

// Titles a link can start with ("MrCheaOusa"), written out per language. Couples' titles come first,
// so "HE" doesn't claim the start of "HE and Lok Chumteav".
const TITLES = [
  [/^h ?e (?:and |& )?lok chumteav /i, { en: 'H.E. & Lok Chumteav', km: 'ឯកឧត្តម និងលោកជំទាវ' }],
  [/^oknha (?:and |& )?lok chumteav /i, { en: 'Oknha & Lok Chumteav', km: 'អ្នកឧកញ៉ា និងលោកជំទាវ' }],
  [/^samdech /i, { en: 'Samdech', km: 'សម្តេច' }],
  [/^h ?e /i, { en: 'H.E.', km: 'ឯកឧត្តម' }],
  [/^lok chumteav /i, { en: 'Lok Chumteav', km: 'លោកជំទាវ' }],
  [/^oknha /i, { en: 'Oknha', km: 'អ្នកឧកញ៉ា' }],
  [/^lok kru /i, { en: 'Lok Kru', km: 'លោកគ្រូ' }],
  [/^neak kru /i, { en: 'Neak Kru', km: 'អ្នកគ្រូ' }],
  [/^mr (?:and |& )?mrs /i, { en: 'Mr. & Mrs.', km: 'លោក និងលោកស្រី' }],
  [/^mrs /i, { en: 'Mrs.', km: 'លោកស្រី' }],
  [/^mr /i, { en: 'Mr.', km: 'លោក' }],
  [/^ms /i, { en: 'Ms.', km: 'អ្នកនាង' }],
  [/^miss /i, { en: 'Miss', km: 'កញ្ញា' }],
  [/^dr /i, { en: 'Dr.', km: 'បណ្ឌិត' }],
  [/^uncle /i, UNCLE],
  [/^aunt(?:ie)? /i, AUNTIE],
] as const

/**
 * A title and name as a link writes them, for guestNameFromLink to read back: "Mr" + "sok dara" is "MrSokDara".
 * Words that don't start with a Latin letter (Khmer) have no capitals to split on, so they keep a dash.
 */
export function linkName(title: string, name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.every(w => /^[a-z]/i.test(w))) return title + words.map(w => w[0]!.toUpperCase() + w.slice(1)).join('')
  return [title, ...words].filter(Boolean).join('-')
}

/**
 * The guest's name as typed into a link, made readable: links are often typed without spaces, so
 * "CheaOusa", "Chea-Ousa" and "chea_ousa" all become "Chea Ousa". A leading title is recognised and
 * written in the page's language: "MrCheaOusa" is "Mr. Chea Ousa" in English, "លោក Chea Ousa" in Khmer;
 * "MrAndMrsCheaOusa" is "Mr. & Mrs. Chea Ousa", "HECheaOusa" is "H.E. Chea Ousa" / "ឯកឧត្តម Chea Ousa".
 * Khmer names are left as they are.
 * `withTitle: false` gives the name alone (for the RSVP form).
 */
export function guestNameFromLink(raw: string, locale: 'km' | 'en' = 'en', withTitle = true) {
  let name = raw.replace(/&/g, ' & ').replace(/[-_+.]+/g, ' ').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    // "HEChea": the capitals of "HE" run straight into the name
    .replace(/^HE(?=\p{Lu}\p{Ll})/u, 'HE ')
    .replace(/\s+/g, ' ').trim().slice(0, 120)
  // Typed all in lower case ("chea ousa"): capitalise each word
  if (!/\p{Lu}/u.test(name)) name = name.replace(/(^|\s)(\p{Ll})/gu, (_, s, c) => s + c.toUpperCase())
  // A title typed in Khmer ("ពូ-សុខ") is recognised too, so the reply form gets the name alone
  const title = TITLES.find(([re, w]) => re.test(`${name} `) || `${name} `.startsWith(`${w.km} `))
  if (!title) return name
  const rest = (title[0].test(`${name} `) ? `${name} `.replace(title[0], '') : name.slice(title[1].km.length)).trim()
  // A title alone, with no name after it, is kept as typed
  if (!rest) return name
  return withTitle ? `${title[1][locale]} ${rest}` : rest
}
/** The guest's name a personal link gives in a language: the Khmer page takes km= (their Khmer name) when the link has one, else to= */
export const linkNameFor = (to: string, km: string | null | undefined, locale: 'km' | 'en') => (locale === 'km' && km?.trim()) || to
/** A cropped photo's place and zoom in its frame (the frame clips it): the same point is kept in view at any zoom */
export const cropStyle = (position = '50% 50%', zoom = 1) => ({ objectPosition: position, transformOrigin: position, scale: zoom })
/** The spouse from a link's `with=` value: wife, husband or the spouse's name; none when missing. */
export const parseSpouse = (v: unknown): Spouse => (typeof v === 'string' ? v.trim().slice(0, 120) : '')

/**
 * What a shared link shows: the page title (browser tab, Google), the title chat apps show, and the description.
 * The couple's own text comes first; the date and time are always added. Used by the invitation and the admin preview.
 */
export function shareMeta(
  wedding: { names: Record<'km' | 'en', { partner1: string, partner2: string }>, share: Record<'km' | 'en', { title: string, description: string }> },
  when: { date: string, time: string },
  locale: 'km' | 'en',
  invite: string,
) {
  const share = wedding.share[locale]
  const names = `${wedding.names[locale].partner1} & ${wedding.names[locale].partner2}`
  return {
    names,
    title: share.title || `${names} | ${invite}`,
    cardTitle: share.title || names,
    description: [share.description || invite, `${when.date} · ${when.time}`].join(' · '),
  }
}

/**
 * The venue's map: what to show in the embedded map and where Directions goes. Coordinates in a full Google Maps
 * link pin the exact spot; a link shared from the phone app has none, but names the place by its ID (ftid=0x…:0x…).
 * Short links (maps.app.goo.gl) can't be read, so the venue and address are searched.
 * Null when there is nothing to find.
 */
export function venueMap(location: { venue: Record<'km' | 'en', string>, address: Record<'km' | 'en', string>, mapUrl: string } | undefined) {
  if (!location) return null
  const { venue, address, mapUrl } = location
  // The place's own pin (!3d…!4d…) before the view's centre (@…)
  const coords = mapUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? mapUrl.match(/[@=](-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/)
  // English first: Google finds Latin-script places more reliably
  const text = [venue.en || venue.km, address.en || address.km].filter(Boolean).join(', ')
  const q = coords ? `${coords[1]},${coords[2]}` : text
  // The ID's second half is the place's number in Google Maps, written in hexadecimal
  const place = coords ? null : mapUrl.match(/[?&]ftid=0x[\da-f]+(?::|%3A)(0x[\da-f]+)/i)
  if (!q && !place) return null
  return {
    embed: `https://maps.google.com/maps?${place ? `cid=${BigInt(place[1]!)}` : `q=${encodeURIComponent(q)}`}&z=17&output=embed`,
    directions: mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
  }
}
