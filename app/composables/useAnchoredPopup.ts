// A popup hanging off a trigger (date picker, select). Rendered in <body> by its component, so no parent's
// overflow or transform can clip it: below the trigger when it fits, above when not, always inside the screen.
// On phones it's a sheet at the bottom of the screen instead.
export function useAnchoredPopup(trigger: Ref<HTMLElement | undefined>, popup: Ref<HTMLElement | undefined>, onClose?: () => void) {
  const open = ref(false)
  const sheet = ref(false)
  const style = ref<Record<string, string>>({})

  function place() {
    const t = trigger.value?.getBoundingClientRect()
    const p = popup.value
    if (!t || !p || sheet.value) return
    const gap = 6, edge = 8
    const fitsBelow = t.bottom + gap + p.offsetHeight <= innerHeight - edge
    const fitsAbove = t.top - gap - p.offsetHeight >= edge
    const top = fitsBelow || !fitsAbove ? t.bottom + gap : t.top - gap - p.offsetHeight
    const left = Math.min(Math.max(edge, t.left), innerWidth - p.offsetWidth - edge)
    style.value = { top: `${top}px`, left: `${left}px`, minWidth: `${t.width}px` }
  }
  function onOutside(e: PointerEvent) {
    const n = e.target as Node
    if (!trigger.value?.contains(n) && !popup.value?.contains(n)) hide(false)
  }
  function listen(on: boolean) {
    const fn = on ? 'addEventListener' : 'removeEventListener'
    window[fn]('scroll', place, { capture: true, passive: true })
    window[fn]('resize', place)
    window[fn]('pointerdown', onOutside as EventListener)
  }

  async function show() {
    sheet.value = matchMedia('(max-width: 640px)').matches
    style.value = { visibility: 'hidden' }
    open.value = true
    await nextTick()
    place()
    if (sheet.value) style.value = {}
    listen(true)
  }
  function hide(refocus = true) {
    if (!open.value) return
    open.value = false
    listen(false)
    onClose?.()
    if (refocus) trigger.value?.focus()
  }
  onBeforeUnmount(() => listen(false))
  return { open, sheet, style, show, hide }
}
