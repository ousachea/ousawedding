// Netlify function for the live (static) site: POST /api/opened (see shared/rsvp.ts)
import { alertWeddingBySlug, sendOpened } from '../../shared/rsvp.ts'
import { blobOpened, withBot } from '../lib/replies.ts'
// Bundled with the function at deploy time, so each couple's chat is known without a database
import weddings from '../../content/weddings.json'

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  const body = await req.json().catch(() => null)
  return new Response(null, { status: await sendOpened(body, { host: new URL(req.url).host, wedding: await withBot(alertWeddingBySlug(weddings, body?.slug)), opened: blobOpened() }) })
}

export const config = { path: '/api/opened' }
