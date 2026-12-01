// Whether the tilt effects (the hero's Polaroids, the floral clusters) follow the phone's gyroscope.
// Off by default: a guest turns it on with the Tilt switch in the sections menu (the only place iPhones are
// asked for motion access). Turning it on is remembered on phones that need no asking.
type DOE = { requestPermission?: () => Promise<string> }
// Called on the class itself: a detached call is an "Illegal invocation" in Safari
const doe = () => window.DeviceOrientationEvent as unknown as DOE | undefined

export function useMotion() {
  const on = useState('motion-on', () => false)
  // Touch screens only: desktops have the API but never send tilt
  const supported = useState('motion-supported', () => false)

  function init() {
    supported.value = 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches
      && !matchMedia('(prefers-reduced-motion: reduce)').matches
    let saved = false
    try { saved = localStorage.getItem('motion') === 'on' } catch {}
    on.value = supported.value && saved && typeof doe()?.requestPermission !== 'function'
  }
  async function toggle() {
    const next = !on.value
    // The permission popup can only come from a tap: this is the one place it is asked
    if (next && typeof doe()?.requestPermission === 'function') {
      const granted = await doe()!.requestPermission!().then(s => s === 'granted', () => false)
      if (!granted) return
    }
    on.value = next
    try { localStorage.setItem('motion', next ? 'on' : 'off') } catch {}
  }
  return { on, supported, init, toggle }
}
