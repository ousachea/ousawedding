// Removes the couple's own bot, here and on the live site; their alerts go back to the shared bot
export default defineEventHandler(async (event) => {
  const { wedding } = await requireWedding(event)
  const live = liveReplies()
  if (!live) throw createError({ statusCode: 503, statusMessage: 'Set REPLIES_KEY in .env and in Netlify first, so the live site forgets the bot too' })
  await live.bot(wedding.slug, null).catch(() => { throw createError({ statusCode: 502, statusMessage: 'Couldn’t reach the live site' }) })
  await useDb().delete('bots', wedding.id)
  return { ok: true }
})
