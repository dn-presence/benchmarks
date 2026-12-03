import { useSyncExternalStore } from 'react'
import { api, type Cart, type CartPayload } from './api'
import { shopNative } from './native'

/** In-memory cart. Never persisted. */
type CartState = { cart: Cart | null; busy: boolean }

let state: CartState = { cart: null, busy: false }
const listeners = new Set<() => void>()

function setState(next: Partial<CartState>) {
  state = { ...state, ...next }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useCart(): CartState {
  return useSyncExternalStore(subscribe, () => state)
}

function applyPayload(payload: CartPayload) {
  if (payload.cart !== null) setState({ cart: payload.cart })
  const firstError = payload.userErrors[0]
  if (firstError !== undefined) shopNative.showAlert(firstError.message)
}

async function run(operation: () => Promise<CartPayload>): Promise<boolean> {
  if (state.busy) return false
  setState({ busy: true })
  try {
    const payload = await operation()
    applyPayload(payload)
    return payload.cart !== null && payload.userErrors.length === 0
  } catch {
    shopNative.showAlert("Couldn't update the cart. Check your connection and try again.")
    return false
  } finally {
    setState({ busy: false })
  }
}

/** Adds one of the variant. The first add creates the cart. */
export function addToCart(variantId: string): Promise<boolean> {
  return run(() => {
    const current = state.cart
    return current === null ? api.cartCreate(variantId, 1) : api.cartLinesAdd(current.id, variantId, 1)
  })
}

/** Sets a line's quantity; 0 removes the line. */
export function updateLine(lineId: string, quantity: number): Promise<boolean> {
  const current = state.cart
  if (current === null) return Promise.resolve(false)
  return run(() => api.cartLinesUpdate(current.id, lineId, quantity))
}
