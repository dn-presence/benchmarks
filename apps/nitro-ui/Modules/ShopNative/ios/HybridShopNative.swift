internal import Foundation
internal import NitroModules
internal import NitroUIRenderer
internal import ObjectiveC
internal import SafariServices
internal import UIKit

final class HybridShopNative: HybridShopNativeSpec {
  func getApiUrlOverride() throws -> String {
    return ProcessInfo.processInfo.environment["SHOP_API_URL"] ?? ""
  }

  func logLine(message: String) throws {
    NSLog("%@", message)
  }

  func setTestId(view: any HybridViewSpec, id: String, onScrollView: Bool) throws {
    let root = ShopNativeViews.uiView(of: view)
    let target = onScrollView ? (ShopNativeViews.firstScrollView(in: root) ?? root) : root
    target.accessibilityIdentifier = id
  }

  func observeNearEnd(view: any HybridViewSpec, onNearEnd: any Callback<(), Void>) throws {
    let root = ShopNativeViews.uiView(of: view)
    guard let scrollView = ShopNativeViews.firstScrollView(in: root) else { return }
    let observer = NearEndObserver(scrollView: scrollView, callback: onNearEnd)
    objc_setAssociatedObject(scrollView, &ShopNativeViews.nearEndKey, observer, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
  }

  func enablePaging(view: any HybridViewSpec, onPageChanged: any Callback<Double, Void>) throws {
    let root = ShopNativeViews.uiView(of: view)
    guard let scrollView = ShopNativeViews.firstScrollView(in: root) else { return }
    scrollView.isPagingEnabled = true
    scrollView.showsHorizontalScrollIndicator = false
    let observer = PageObserver(scrollView: scrollView, callback: onPageChanged)
    objc_setAssociatedObject(scrollView, &ShopNativeViews.pageKey, observer, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
  }

  func openBrowser(url: String) throws {
    guard let target = URL(string: url) else { return }
    DispatchQueue.main.async {
      guard let presenter = ShopNativeViews.topViewController() else { return }
      let browser = SFSafariViewController(url: target)
      presenter.present(browser, animated: true)
    }
  }

  func showAlert(message: String) throws {
    DispatchQueue.main.async {
      guard let presenter = ShopNativeViews.topViewController() else { return }
      let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
      alert.addAction(UIAlertAction(title: "OK", style: .default))
      presenter.present(alert, animated: true)
    }
  }
}

enum ShopNativeViews {
  static var nearEndKey: UInt8 = 0
  static var pageKey: UInt8 = 0

  static func uiView(of view: any HybridViewSpec) -> UIView {
    return view.view
  }

  static func firstScrollView(in root: UIView) -> UIScrollView? {
    if let scrollView = root as? UIScrollView { return scrollView }
    var queue: [UIView] = root.subviews
    while queue.isEmpty == false {
      let next = queue.removeFirst()
      if let scrollView = next as? UIScrollView { return scrollView }
      queue.append(contentsOf: next.subviews)
    }
    return nil
  }

  static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let windows = scenes.flatMap { $0.windows }
    guard let window = windows.first(where: { $0.isKeyWindow }) ?? windows.first else { return nil }
    var controller = window.rootViewController
    while let presented = controller?.presentedViewController {
      controller = presented
    }
    return controller
  }
}

/// Reports when the remaining content below the viewport is shorter than one viewport.
final class NearEndObserver: NSObject {
  private var observations: [NSKeyValueObservation] = []
  private let callback: any Callback<(), Void>
  private var wasNear = false
  private var lastContentHeight: CGFloat = -1

  init(scrollView: UIScrollView, callback: any Callback<(), Void>) {
    self.callback = callback
    super.init()
    observations.append(scrollView.observe(\.contentOffset, options: [.new]) { [weak self] view, _ in
      self?.check(view)
    })
    observations.append(scrollView.observe(\.contentSize, options: [.new]) { [weak self] view, _ in
      self?.check(view)
    })
  }

  private func check(_ scrollView: UIScrollView) {
    let viewport = scrollView.bounds.height
    let contentHeight = scrollView.contentSize.height
    guard viewport > 0, contentHeight > 0 else { return }
    let visibleBottom = scrollView.contentOffset.y + viewport - scrollView.adjustedContentInset.bottom
    let remaining = contentHeight - visibleBottom
    let near = remaining < viewport
    if near && (wasNear == false || contentHeight != lastContentHeight) {
      lastContentHeight = contentHeight
      let callback = self.callback
      // Leave UIKit's layout pass before JavaScript changes the list.
      DispatchQueue.main.async { callback.callAndForget(()) }
    }
    wasNear = near
  }
}

/// Reports the page index of a horizontally paged scroll view.
final class PageObserver: NSObject {
  private var observation: NSKeyValueObservation?
  private let callback: any Callback<Double, Void>
  private var page = 0

  init(scrollView: UIScrollView, callback: any Callback<Double, Void>) {
    self.callback = callback
    super.init()
    observation = scrollView.observe(\.contentOffset, options: [.new]) { [weak self] view, _ in
      self?.check(view)
    }
  }

  private func check(_ scrollView: UIScrollView) {
    let width = scrollView.bounds.width
    guard width > 0 else { return }
    let next = max(0, Int((scrollView.contentOffset.x / width).rounded()))
    guard next != page else { return }
    page = next
    let callback = self.callback
    DispatchQueue.main.async { callback.callAndForget(Double(next)) }
  }
}
