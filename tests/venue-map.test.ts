import { test } from 'node:test'
import assert from 'node:assert/strict'
import { venueMap } from '../shared/utils/wedding.ts'

const at = (mapUrl: string, venue = 'Grandma’s house') => venueMap({ venue: { km: '', en: venue }, address: { km: '', en: '' }, mapUrl })?.embed

test('the map pins the exact place a Google Maps link gives', () => {
  assert.match(at('https://www.google.com/maps/place/X/@1.5,2.5,17z/data=!3d11.17!4d104.89')!, /\?q=11\.17%2C104\.89&/)
  // Shared from the iPhone app: no coordinates, only the place's ID
  assert.match(at('https://maps.google.com/?q=House&ftid=0x310965007ad3b373:0xc45b6068ccfc019d&entry=gps')!, /\?cid=14149008657546477981&/)
  assert.match(at('https://maps.google.com/?ftid=0x310965007ad3b373%3A0xc45b6068ccfc019d', '')!, /\?cid=14149008657546477981&/)
})

test('without a place in the link, the venue is searched', () => {
  assert.match(at('https://maps.app.goo.gl/abc')!, /\?q=Grandma/)
  assert.equal(at('https://maps.app.goo.gl/abc', ''), undefined)
})
