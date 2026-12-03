export const colors = {
  background: '#FFFFFF',
  surface: '#F4F1EC',
  skeleton: '#EDE9E3',
  border: '#E6E1D9',
  text: '#1C1B19',
  textMuted: '#6E6A63',
  sale: '#B4361E',
  body: '#3D3A35',
  white: '#FFFFFF',
  bannerOverlay: 'rgba(28, 27, 25, 0.72)',
  dotInactive: 'rgba(28, 27, 25, 0.25)',
} as const

export type Money = { amount: string; currencyCode: string }

/** `"75.0"` → `$75.00`. All prices are USD. */
export function formatMoney(money: Money | null | undefined): string {
  if (money === null || money === undefined) return ''
  const value = Number(money.amount)
  return `$${(Number.isFinite(value) ? value : 0).toFixed(2)}`
}

export function isOnSale(price: Money | null | undefined, compareAt: Money | null | undefined): boolean {
  if (price === null || price === undefined || compareAt === null || compareAt === undefined) return false
  return Number(compareAt.amount) > Number(price.amount)
}

/** Adds the `width` query parameter the spec requires before loading an API image URL. */
export function sizedImageUrl(url: string, width: number): string {
  return `${url}${url.includes('?') ? '&' : '?'}width=${width}`
}
