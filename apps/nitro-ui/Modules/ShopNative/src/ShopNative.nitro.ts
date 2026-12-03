import { Android, iOS, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/ShopNative'

/**
 * Small platform services the Everbloom app needs that NitroUI does not expose:
 * the endpoint override, the benchmark log marker, accessibility identifiers,
 * scroll position callbacks, paging, and an in-app browser.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridShopNative' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridShopNative' } })
export declare class ShopNative extends HybridObject {
  public constructor()

  /** iOS: the SHOP_API_URL launch environment variable. Android: the SHOP_API_URL build setting. Empty when unset. */
  getApiUrlOverride(): string

  /** Writes one line to the system log (NSLog on iOS, Logcat on Android). */
  logLine(message: string): void

  /**
   * Sets the accessibility identifier (iOS) / view tag + resource-like test id (Android) of the view.
   * When `onScrollView` is true the identifier goes on the first scroll view inside `view` instead.
   */
  setTestId(view: View, id: string, onScrollView: boolean): void

  /**
   * Observes the first vertical scroll view inside `view`. Calls `onNearEnd` when the
   * remaining content below the viewport is less than one viewport height.
   */
  observeNearEnd(view: View, onNearEnd: () => void): void

  /**
   * Turns on paging for the first scroll view inside `view` (a horizontal list) and
   * reports the current page index when it changes.
   */
  enablePaging(view: View, onPageChanged: (page: number) => void): void

  /** Opens the URL in an in-app browser (SFSafariViewController) on iOS, the system browser on Android. */
  openBrowser(url: string): void

  /** Shows a native alert with a single OK button. */
  showAlert(message: string): void
}
