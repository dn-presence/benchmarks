# Notes

Everbloom built with NitroUI 0.3.0 (React 19.3, Static Hermes, UIKit / Android views).

## Structure

- `src/App.tsx`: navigation tree. A root native stack holds `Tabs` and `Product`. `Tabs` is a custom bottom tab
  navigator (`src/navigation.tsx`) with three tabs; the Home tab nests a native stack (`Home`, `Collection`).
- `src/screens/*`: Home, Collection, Product, Search, Cart.
- `src/api.ts`: the GraphQL operations from `spec/storefront.graphql`, copied verbatim, sent with `fetch` as plain
  `POST` requests with `operationName`.
- `src/cart.ts`: the in-memory cart store.
- `src/images.ts`: remote image loaders (NitroUI `ImageLoader` + `fetch`) with the `width` query parameter.
- `Modules/ShopNative`: an app-local Nitro module (Swift + Kotlin) for platform services NitroUI does not expose.

## Decisions where the spec is silent

- **Tab bar.** NitroUI's `createBottomTabNavigator` uses a native `UITabBarController`. It cannot hide the bar for
  one pushed screen, and its badge cannot carry an accessibility identifier. The app therefore uses a small custom
  tab navigator built on React Navigation's `TabRouter` (the same router NitroUI's navigator uses) and draws the tab
  bar from the design (49 pt + safe area, icons from the design, badge). Visited tabs stay mounted and are hidden
  (`setHidden`) when inactive, so each tab keeps its stack.
- **Product screen placement.** Product is pushed on the root stack, above the tabs, so the tab bar is hidden for it
  with the native push transition. Back returns to whichever screen opened it (Home, Collection, Search or a
  previous Product). After "Add to cart" the app pops the Product screens and selects the Cart tab; the Home tab keeps
  its Home/Collection stack.
- **Navigation bars** are drawn in React (back chevron + title from the design) with the native bar hidden, so the
  back button can carry the `back` identifier. The native back swipe is not available on these screens.
- **Collection header.** The title, description and sort chips stay fixed above the scrolling product grid
  (`product-grid`). The title shown is the collection title passed from Home.
- **2-column grids** in Collection are rendered as one recycled `List` row per pair of products, so the grid is lazy
  (only on-screen rows plus the list's buffer are bound).
- **Infinite scroll** uses a native observer on the list's scroll view (`ShopNative.observeNearEnd`): when the
  content remaining below the viewport is shorter than one viewport height, the next page is requested with
  `after: endCursor`, until `hasNextPage` is false. Only one page request runs at a time.
- **Loading indicator.** NitroUI has no activity indicator component, and animations beyond the defaults are not
  allowed, so the end-of-list indicator is a static "Loading…" caption. First loads show skeletons from the design.
- **Horizontal rows** (collection chips, collection carousel, sort chips, recommendations, product images) are
  horizontal `List`s. The product image carousel turns on native paging (`isPagingEnabled` on iOS,
  `PagerSnapHelper` on Android) and reports the current page for the dots. Dots are indicators only.
- **"See all"** link shown in the Home design is not in the spec's behaviour list and has no defined destination, so
  it is omitted.
- **Price display.** Product grid cards (Home and Collection) show the sale price and the struck-through compare-at
  price. Search rows and recommendation cards show the plain price, as in their designs. The struck-through text is a
  `Text` with a 1 pt line drawn over it (NitroUI `Text` has no strikethrough style).
- **Variant selection.** Tapping a pill selects the variant whose `selectedOptions` equal the current selection with
  that option changed. If no variant matches exactly, the first variant that has the tapped value is selected.
- **Cart.** Cart operations run one at a time; taps on the stepper or Add to cart while a cart request is in flight
  are ignored (Add to cart is shown disabled). `userErrors[0].message` is shown in a native alert. A failed cart
  request (network error) also shows an alert.
- **Empty cart** shows the design's empty state, including its "Start shopping" button, which selects the Home tab.
- **Search** trims the field; an empty or whitespace-only field shows "Search across 995 products by name.".
  Responses for a query that is no longer current are discarded. The results count reads "`<totalCount>` results".
- **Error state.** Home, Collection, Product and Search show "Couldn't load products" / "Check your connection and
  try again." / "Retry"; Retry repeats the failed request. A failed next-page request leaves the loaded items and is
  retried on the next scroll near the end.
- **Search field** uses NitroUI's `TextInput`, which has no font-size or placeholder-color props, so it uses the
  platform defaults (17 pt) instead of the design's 16 pt.
- **Letter spacing** on the wordmark and the "Featured collection" label is not supported by NitroUI `Text`, so it is
  omitted. The label is upper-cased in the string.
- **Images** are requested with `?width=N` / `&width=N` only (1080 banner and carousel, 480 cards, 240 thumbnails),
  loaded with `fetch` into NitroUI's `ImageLoader`, which decodes for the view's size and loads when visible. Loaders
  are cached per URL in memory (LRU, 300 entries). Image views show `surface` (#F4F1EC) until loaded.
- **Light appearance only**: `UIUserInterfaceStyle = Light` on iOS, a light theme on Android. Portrait only, iPhone
  only (`TARGETED_DEVICE_FAMILY = 1`).
- **Launch screen**: an empty `UILaunchScreen` (plain white); Android uses a white window background.
- **Local network**: `NSAllowsArbitraryLoads` and `NSAllowsLocalNetworking` on iOS; `usesCleartextTraffic` on
  Android. iOS shows its Local Network permission prompt the first time the app reaches a LAN address.
- **Endpoint override**: iOS reads `SHOP_API_URL` from the process environment on the first request. Android reads
  the `SHOP_API_URL` Gradle property / environment variable at build time into a string resource.
- **Accessibility identifiers** are set natively by `ShopNative.setTestId` from a React ref (NitroUI has no
  `testID` prop). For scrolling containers (`home-scroll`, `product-grid`, `search-results`, `product-carousel`) the
  identifier is put on the underlying `UIScrollView` / `UICollectionView`. The cart badge identifier is on the badge
  label. On Android the identifier is stored as a keyed view tag (`R.id.shopbench_test_id`); NitroUI uses the plain tag itself, and views have no runtime resource-id.
- **Log marker** `SHOPBENCH home_ready` is written once per process with `NSLog` (Logcat tag `SHOPBENCH` on
  Android) right after Home commits its loaded content. The app writes no other logs.

## Dependencies added

- `@react-navigation/core` 7.24.0 and `@react-navigation/routers` 7.6.5: already dependencies of
  `nitro-ui-navigation`; imported directly to build the custom tab navigator with the same router.
- `app-shopnative` (local workspace module in `Modules/ShopNative`, not third-party): Swift/Kotlin code for
  `SHOP_API_URL`, the log marker, accessibility identifiers, scroll/page observation, the in-app browser
  (`SFSafariViewController`) and alerts.

No other dependencies were added. The template's `nitro-ui-glass` dependency was removed because it is unused.

## Not met / limitations

- **In-app browser on Android**: NitroUI has no in-app browser and Custom Tabs would need a new dependency
  (`androidx.browser`), so Android opens the checkout URL in the system browser. iOS uses `SFSafariViewController`.
- **Android test ids** are keyed view tags, not resource-ids, so UiAutomator cannot select them by id.
- **Signed device build** was compiled only with `CODE_SIGNING_ALLOWED=NO`; no Apple team was available here to
  verify the `DEVELOPMENT_TEAM` (automatic signing) command on a device.

## Verification done

- iOS Simulator (Release, iPhone 17 Pro, iOS 27.2), driven by an XCUITest harness kept outside this repo: Home
  loads; a collection opens and pages to its end (84 products); all four sorts reorder the grid; search returns
  results and pages to the end; product options switch the variant; a recommendation opens another product; Add to
  cart switches to Cart and the badge shows 1; the stepper changes quantity and subtotal; reducing to 0 shows the
  empty state; Check out presents the in-app browser; every identifier in the spec was found.
- With `SHOP_API_URL` pointing at a local port with nothing listening, Home shows the error state; Retry loads Home
  after a proxy starts on that port.
- `SHOPBENCH home_ready` appears once per launch in `log stream` on the simulator.
- Android: the release APK launches on an emulator (API 36) and Home loads (`SHOPBENCH home_ready` in Logcat).
- iOS device Release build (arm64, signing disabled) compiles.
