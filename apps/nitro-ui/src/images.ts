import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { sizedImageUrl } from './theme'

const MAX_LOADERS = 300
const loaders = new Map<string, ImageLoader>()

/**
 * Returns a shared loader for an API image URL at the given `width`.
 * The native view requests the image when it becomes visible.
 */
export function remoteImage(url: string | null | undefined, width: number): ImageLoader | undefined {
  if (url === null || url === undefined || url.length === 0) return undefined
  const sized = sizedImageUrl(url, width)
  const cached = loaders.get(sized)
  if (cached !== undefined) {
    // Refresh recency.
    loaders.delete(sized)
    loaders.set(sized, cached)
    return cached
  }
  const loader = new ImageLoader(async () => {
    const response = await fetch(sized)
    if (response.ok === false) throw new Error(`Image HTTP ${response.status}`)
    return response.arrayBuffer()
  })
  loaders.set(sized, loader)
  if (loaders.size > MAX_LOADERS) {
    const oldest = loaders.keys().next().value
    if (oldest !== undefined) loaders.delete(oldest)
  }
  return loader
}
