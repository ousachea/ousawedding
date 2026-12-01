// Couples who agreed to be shown on the business home page (privacy.showcase), newest wedding first.
// Only what their public invitation already shows: names, date, cover photo and address. Read at build time.
export default defineEventHandler(async (): Promise<ShowcaseWedding[]> => {
  const weddings = await useDb().all<Wedding>('weddings')
  return weddings
    .filter(w => !w.isSample && w.privacy.showcase)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((w) => {
      const { display } = weddingDates(w.date, w.rsvp.deadline, w.timezone)
      const name = (l: Locale) => `${w.names[l].partner1} & ${w.names[l].partner2}`
      return {
        slug: w.slug,
        names: { km: name('km'), en: name('en') },
        date: { km: display.km.date, en: display.en.date },
        // The 1200×630 crop when it matches the cover: already the right shape for a card
        image: w.shareImage?.cover === w.coverImage ? w.shareImage.url : w.coverImage,
        imagePosition: w.shareImage?.cover === w.coverImage ? '50% 50%' : (w.coverPosition || '50% 30%'),
        accent: w.theme.secondary,
      }
    })
})
