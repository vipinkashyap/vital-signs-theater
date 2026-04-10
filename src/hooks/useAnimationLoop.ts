import { useEffect, useRef } from 'react'

/**
 * Runs a requestAnimationFrame loop, calling `callback` with delta time
 * in seconds on each frame. Automatically cleans up on unmount.
 */
export function useAnimationLoop(callback: (dt: number) => void) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    let rafId: number
    let lastTime = 0

    function frame(time: number) {
      if (lastTime === 0) lastTime = time
      const dt = Math.min((time - lastTime) / 1000, 0.1) // cap at 100ms to avoid jumps
      lastTime = time
      callbackRef.current(dt)
      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafId)
  }, [])
}
