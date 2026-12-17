import { isBotToken } from '~~/shared/rsvp'

// Saves the couple's own bot: { token } from @BotFather. Checked with Telegram first, then saved on the live
// site (where the alerts are sent from) and here. Without REPLIES_KEY it can't reach the live site, so it refuses.
export default defineEventHandler(async (event) => {
  const { wedding } = await requireWedding(event)
  const body = await readBody<{ token?: unknown }>(event).catch(() => null)
  const token = typeof body?.token === 'string' ? body.token.trim() : ''
  if (!isBotToken(token)) throw createError({ statusCode: 400, statusMessage: 'That doesn’t look like a bot token from @BotFather' })
  const me = await $fetch<{ result: { username: string } }>(`https://api.telegram.org/bot${token}/getMe`, { timeout: 15_000 }).catch(() => null)
  if (!me) throw createError({ statusCode: 400, statusMessage: 'Telegram doesn’t know this token. Copy it again from @BotFather.' })
  const live = liveReplies()
  if (!live) throw createError({ statusCode: 503, statusMessage: 'Set REPLIES_KEY in .env and in Netlify first, so the live site gets the bot too' })
  // shortcut: the live copy is keyed by the couple's address; changing the address later needs the bot saved again
  await live.bot(wedding.slug, token).catch(() => { throw createError({ statusCode: 502, statusMessage: 'Couldn’t reach the live site. Is it deployed with REPLIES_KEY?' }) })
  await useDb().set('bots', wedding.id, { token, username: me.result.username })
  return { username: me.result.username }
})
