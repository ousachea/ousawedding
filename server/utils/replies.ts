import { replyKey, type OpenedStore, type Reply, type ReplyStore } from '~~/shared/rsvp'

/** Replies sent to the dev server (trying the invitation on this computer), kept in .data/local/ */
export function localReplies(): ReplyStore {
  return {
    async save(slug, reply) {
      const id = replyKey(slug, reply.name)
      const before = await useDb().get('replies', id)
      await useDb().set('replies', id, { ...reply, slug })
      return !!before
    },
    list: slug => useDb().where<Reply>('replies', 'slug', slug),
  }
}

/** Guests who opened their link on the dev server, kept in .data/local/ */
export function localOpened(): OpenedStore {
  return {
    async add(slug, name, at) {
      await useDb().set('opened', replyKey(slug, name), { slug, name, at })
      return (await useDb().where('opened', 'slug', slug)).length
    },
    list: async slug => (await useDb().where<{ name: string }>('opened', 'slug', slug)).map(o => replyKey(slug, o.name)),
  }
}

/**
 * The live site's replies, fetched with REPLIES_KEY (netlify/functions/replies.ts). `null` when that isn't
 * set up: no key, or the site address is this computer.
 */
export function liveReplies() {
  const key = process.env.REPLIES_KEY
  const site = (useRuntimeConfig().public.siteUrl || '').replace(/\/$/, '')
  if (!key || !/^https:\/\//.test(site)) return null
  const call = <T = Reply[]>(query: Record<string, string>, method: 'GET' | 'DELETE' = 'GET') =>
    $fetch<T>(`${site}/api/replies`, { method, query, headers: { authorization: `Bearer ${key}` }, timeout: 15_000 })
  return {
    list: (slug: string) => call({ slug }),
    remove: (slug: string, name: string) => call({ slug, name }, 'DELETE'),
    opened: (slug: string) => call<string[]>({ slug, opened: '1' }),
    /** Saves the couple's own bot token on the live site, or removes it (null) */
    bot: (slug: string, token: string | null) => $fetch(`${site}/api/bot`, { method: token ? 'PUT' : 'DELETE', query: { slug }, body: token ? { token } : undefined, headers: { authorization: `Bearer ${key}` }, timeout: 15_000 }),
  }
}
