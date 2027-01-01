import { useLayoutEffect, useState } from 'react'

/** Whether a scene may move: asked to, on screen, and Reduce Motion is off. */
export function useMotion(enabled: boolean) {
  const [allowed, setAllowed] = useState(false)
  useLayoutEffect(() => {
    if (!enabled) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => setAllowed(!reduce.matches && !document.hidden)
    check()
    reduce.addEventListener('change', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      reduce.removeEventListener('change', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled])
  return enabled && allowed
}
