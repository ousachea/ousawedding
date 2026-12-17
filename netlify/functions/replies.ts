// Netlify function for the live site: the admin (on your computer) reads and deletes a couple's replies here.
// GET /api/replies?slug=<couple> lists them (with &opened=1: the guests who opened their link); DELETE /api/replies?slug=<couple>&name=<guest> removes one.
// Guarded by REPLIES_KEY, a secret set both in Netlify and in your .env: replies hold guests' phone numbers.
import { allowed, blobOpened, blobReplies, deleteReply } from '../lib/replies.ts'

export default async (req: Request) => {
  if (!process.env.REPLIES_KEY) return new Response(null, { status: 503 })
  if (!allowed(req)) return new Response(null, { status: 401 })
  const url = new URL(req.url)
  const slug = url.searchParams.get('slug') ?? ''
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return new Response(null, { status: 400 })
  if (req.method === 'GET' && url.searchParams.has('opened')) return Response.json(await blobOpened().list(slug), { headers: { 'cache-control': 'no-store' } })
  if (req.method === 'GET') return Response.json(await blobReplies().list(slug), { headers: { 'cache-control': 'no-store' } })
  if (req.method === 'DELETE') {
    const name = url.searchParams.get('name') ?? ''
    if (!name) return new Response(null, { status: 400 })
    await deleteReply(slug, name)
    return new Response(null, { status: 204 })
  }
  return new Response(null, { status: 405 })
}

export const config = { path: '/api/replies' }
