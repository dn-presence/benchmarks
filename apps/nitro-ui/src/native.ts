import { useCallback, useEffect, useRef } from 'react'
import { ShopNative } from 'app-shopnative'
import type { ViewSpec } from 'nitro-ui-renderer'

export const shopNative = new ShopNative()

let homeReadyLogged = false

/** Writes the benchmark marker once per process. */
export function logHomeReady() {
  if (homeReadyLogged) return
  homeReadyLogged = true
  shopNative.logLine('SHOPBENCH home_ready')
}

/** Ref callback that sets the accessibility identifier on the mounted native view. */
export function useTestId<T extends ViewSpec>(id: string, onScrollView = false) {
  return useCallback(
    (view: T | null) => {
      if (view !== null) shopNative.setTestId(view, id, onScrollView)
    },
    [id, onScrollView],
  )
}

/** Ref callback for a wrapper view around a vertical List: sets its id and reports when near the end. */
export function useNearEndList(id: string, onNearEnd: () => void) {
  const latest = useRef(onNearEnd)
  useEffect(() => {
    latest.current = onNearEnd
  })
  return useCallback(
    (view: ViewSpec | null) => {
      if (view === null) return
      shopNative.setTestId(view, id, true)
      shopNative.observeNearEnd(view, () => latest.current())
    },
    [id],
  )
}
