import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addGuestToTitles, fixPartialRedirect, personalLink, setShareUrl, withGuestName } from '../shared/guest-preview.ts'
import { guestNameFromLink, inviteLink, linkName, linkNameFor, parseSpouse, withSpouse } from '../shared/utils/wedding.ts'

const page = (lang: string) => `<html lang="${lang}"><head><title>Ousa &amp; Kanha</title><meta property="og:title" content="Ousa & Kanha"><meta name="twitter:title" content="Ousa & Kanha"><meta property="og:description" content="x"></head></html>`

test('the guest name leads the title, og:title and twitter:title, in the page language', () => {
  const km = addGuestToTitles(page('km'), ' Chea Phalla ')
  assert.match(km, /<title>សូមគោរពជូន Chea Phalla \| Ousa &amp; Kanha<\/title>/)
  assert.match(km, /og:title" content="សូមគោរពជូន Chea Phalla \| Ousa & Kanha"/)
  assert.match(km, /twitter:title" content="សូមគោរពជូន Chea Phalla \| /)
  assert.match(km, /og:description" content="x"/)
  assert.match(addGuestToTitles(page('en'), 'Kieran Glover'), /<title>Specially for Kieran Glover \| /)
})

test('names cannot break out of the tags, and empty names change nothing', () => {
  const out = addGuestToTitles(page('en'), '"><script>alert(1)</script>')
  assert.ok(!out.includes('<script>'))
  assert.match(out, /content="Specially for &quot;&gt;&lt;script&gt;/)
  assert.equal(addGuestToTitles(page('en'), '   '), page('en'))
})

test('only successful HTML responses are rewritten', async () => {
  const html = await withGuestName(new Response(page('en'), { headers: { 'content-type': 'text/html; charset=utf-8', 'content-length': '1' } }), 'A')
  assert.match(await html.text(), /Specially for A/)
  assert.equal(html.headers.get('content-length'), null)
  const css = new Response('body{}', { headers: { 'content-type': 'text/css' } })
  assert.equal(await withGuestName(css, 'A'), css)
})

test('a spouse joins the name in the page language, on the letter and in link previews', () => {
  assert.equal(withSpouse('Sok Dara', 'wife', 'en'), 'Sok Dara and wife')
  assert.equal(withSpouse('Sok Dara', 'husband', 'km'), 'Sok Dara និងស្វាមី')
  assert.equal(withSpouse('Sok Dara', '', 'en'), 'Sok Dara')
  assert.equal(withSpouse('Mr. Sok Dara', 'MrsChanSophea', 'en'), 'Mr. Sok Dara & Mrs. Chan Sophea')
  assert.equal(withSpouse('លោក Sok Dara', 'MrsChanSophea', 'km'), 'លោក Sok Dara និងលោកស្រី Chan Sophea')
  assert.match(addGuestToTitles(page('km'), 'Chea Phalla', 'wife'), /<title>សូមគោរពជូន Chea Phalla និងភរិយា \| /)
  assert.match(addGuestToTitles(page('en'), 'Chea Phalla', 'husband'), /<title>Specially for Chea Phalla and husband \| /)
})

test('personal links carry the spouse: wife, husband or a name', () => {
  assert.equal(inviteLink({ slug: 'w' }, 'Sok Dara', 'https://x.app/', 'en', 'wife'), 'https://x.app/w/?to=Sok%20Dara&with=wife')
  assert.equal(inviteLink({ slug: 'w' }, 'Sok', 'https://x.app', 'km'), 'https://x.app/km/w/?to=Sok')
  assert.equal(parseSpouse('husband'), 'husband')
  assert.equal(parseSpouse(' MrsChanSophea '), 'MrsChanSophea')
  assert.equal(inviteLink({ slug: 'w' }, 'MrSokDara', '', 'en', 'Mrs Chan & Co'), '/w/?to=MrSokDara&with=Mrs%20Chan%20%26%20Co')
  assert.equal(parseSpouse(['wife']), '')
})

test('a personal link previews as itself, so Facebook keeps the guest’s name', async () => {
  const og = '<html lang="en"><head><title>A</title><meta property="og:title" content="A"><meta property="og:url" content="https://site.app/ousa-kanha/"></head></html>'
  const link = personalLink(new URL('https://site.app/ousa-kanha?to=MrChea&with=wife&fbclid=xyz'))
  assert.equal(link, 'https://site.app/ousa-kanha/?to=MrChea&with=wife')
  assert.equal(personalLink(new URL('https://site.app/km/ousa-kanha/?to=%E1%9E%9F%E1%9E%BB%E1%9E%81')), 'https://site.app/km/ousa-kanha/?to=%E1%9E%9F%E1%9E%BB%E1%9E%81')
  assert.match(setShareUrl(og, link), /og:url" content="https:\/\/site.app\/ousa-kanha\/\?to=MrChea&amp;with=wife"/)
  const res = await withGuestName(new Response(og, { headers: { 'content-type': 'text/html' } }), 'MrChea', '', link)
  assert.match(await res.text(), /og:url" content="https:\/\/site.app\/ousa-kanha\/\?to=MrChea&amp;with=wife"/)
})

test('a short link asked for in part still redirects, so Facebook reaches the page', () => {
  const url = new URL('https://site.app/ousa-kanha/msChhonSrey')
  const partial = new Response('Redirecting to /ousa-kanha/?to=msChhonSrey', { status: 206, headers: { location: '/ousa-kanha/?to=msChhonSrey' } })
  const fixed = fixPartialRedirect(partial, url)
  assert.equal(fixed.status, 301)
  assert.equal(fixed.headers.get('location'), 'https://site.app/ousa-kanha/?to=msChhonSrey')
  // Real partial content (no redirect) is left alone
  const media = new Response('abc', { status: 206 })
  assert.equal(fixPartialRedirect(media, url), media)
})

test('a title and name built into a link read back the same', () => {
  assert.equal(linkName('Mr', ' sok  dara '), 'MrSokDara')
  assert.equal(guestNameFromLink(linkName('Mr', 'sok dara'), 'en'), 'Mr. Sok Dara')
  assert.equal(guestNameFromLink(linkName('HE', 'Sok Dara'), 'km'), 'ឯកឧត្តម Sok Dara')
  assert.equal(guestNameFromLink(linkName('LokChumteav', 'Chan Sophea'), 'en'), 'Lok Chumteav Chan Sophea')
  assert.equal(guestNameFromLink(linkName('Mr', 'សុខ ដារ៉ា'), 'km'), 'លោក សុខ ដារ៉ា')
  assert.equal(guestNameFromLink(linkName('Uncle', 'Sok Dara'), 'km'), 'ពូ Sok Dara')
  assert.equal(guestNameFromLink('AuntSophea', 'en'), 'Auntie Sophea')
  assert.equal(withSpouse(guestNameFromLink('UncleSokDara', 'en'), 'wife', 'en'), 'Uncle Sok Dara & Auntie')
  assert.equal(withSpouse(guestNameFromLink('UncleSokDara', 'km'), 'wife', 'km'), 'ពូ Sok Dara និងមីង')
  assert.equal(withSpouse(guestNameFromLink('AuntieSophea', 'en'), 'husband', 'en'), 'Auntie Sophea & Uncle')
  assert.equal(withSpouse(guestNameFromLink('MrSokDara', 'en'), 'wife', 'en'), 'Mr. Sok Dara and wife')
  assert.equal(linkName('', 'Mrs Chan Sophea'), 'MrsChanSophea')
  assert.equal(withSpouse(guestNameFromLink(linkName('Mr', 'Sok Dara'), 'en'), linkName('', 'Mrs Chan Sophea'), 'en'), 'Mr. Sok Dara & Mrs. Chan Sophea')
})

test('a link can carry the guest’s Khmer name (km=) for the Khmer page', () => {
  const to = linkName('Uncle', 'Sok Dara')
  const km = linkName('Uncle', 'សុខ ដារ៉ា')
  assert.equal(guestNameFromLink(linkNameFor(to, km, 'km'), 'km'), 'ពូ សុខ ដារ៉ា')
  assert.equal(guestNameFromLink(linkNameFor(to, km, 'en'), 'en'), 'Uncle Sok Dara')
  assert.equal(linkNameFor(to, null, 'km'), to)
  // A Khmer title typed by hand: written per language, and left off the reply form's name
  assert.equal(guestNameFromLink('ពូ-សុខ-ដារ៉ា', 'en'), 'Uncle សុខ ដារ៉ា')
  assert.equal(guestNameFromLink('ពូ-សុខ-ដារ៉ា', 'km', false), 'សុខ ដារ៉ា')
  assert.equal(guestNameFromLink('លោក-និងលោកស្រី-សុខ', 'km', false), 'សុខ')
  assert.equal(guestNameFromLink('លោកជំទាវ-ចាន់', 'km'), 'លោកជំទាវ ចាន់')
  assert.equal(linkNameFor(to, ' ', 'km'), to)
  assert.match(personalLink(new URL(`https://site.app/km/w/?to=${to}&km=${encodeURIComponent(km)}&x=1`)), /\?to=UncleSokDara&km=Uncle-/)
})
