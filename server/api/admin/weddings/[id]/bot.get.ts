// The couple's own Telegram bot, if they have one, and the shared bot: their @usernames only, never a token
export default defineEventHandler(async (event) => {
  const { wedding } = await requireWedding(event)
  const token = process.env.TELEGRAM_BOT_TOKEN
  const shared = token ? await $fetch<{ result: { username: string } }>(`https://api.telegram.org/bot${token}/getMe`, { timeout: 15_000 }).catch(() => null) : null
  return { username: (await coupleBot(wedding.id))?.username ?? null, shared: shared?.result.username ?? null }
})
