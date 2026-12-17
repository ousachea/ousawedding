// Netlify function for the live site: the admin (on your computer) saves or removes a couple's own bot here.
// PUT /api/bot?slug=<couple> with { token } saves it; DELETE /api/bot?slug=<couple> removes it. Nothing reads
// a token back out: only the alert functions use it. Guarded by REPLIES_KEY, like the replies.
import { isBotToken } from '../../shared/rsvp.ts'
import { allowed, bots } from '../lib/replies.ts'

export default async (req: Request) => {
  if (!process.env.REPLIES_KEY) return new Response(null, { status: 503 })
  if (!allowed(req)) return new Response(null, { status: 401 })
  const slug = new URL(req.url).searchParams.get('slug') ?? ''
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return new Response(null, { status: 400 })
  if (req.method === 'PUT') {
    const body = await req.json().catch(() => null)
    if (!isBotToken(body?.token)) return new Response(null, { status: 400 })
    await bots().setJSON(slug, { token: body.token })
    return new Response(null, { status: 204 })
  }
  if (req.method === 'DELETE') {
    await bots().delete(slug)
    return new Response(null, { status: 204 })
  }
  return new Response(null, { status: 405 })
}

export const config = { path: '/api/bot' }
