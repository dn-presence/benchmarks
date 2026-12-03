package com.margelo.nitro.app.shopnative

import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.PagerSnapHelper
import androidx.recyclerview.widget.RecyclerView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

class HybridShopNative : HybridShopNativeSpec() {
  private val handler = Handler(Looper.getMainLooper())

  override fun getApiUrlOverride(): String {
    val context = AndroidHost.context
    val id = context.resources.getIdentifier("shop_api_url", "string", context.packageName)
    return if (id == 0) "" else context.getString(id)
  }

  override fun logLine(message: String) {
    Log.i("SHOPBENCH", message)
  }

  override fun setTestId(view: HybridViewSpec, id: String, onScrollView: Boolean) {
    val root = androidView(view) ?: return
    val target = if (onScrollView) firstScrollable(root) ?: root else root
    // NitroUI keeps its own state in the plain tag, so the id goes under an app resource key.
    val context = target.context
    val key = context.resources.getIdentifier("shopbench_test_id", "id", context.packageName)
    if (key != 0) target.setTag(key, id)
  }

  override fun observeNearEnd(view: HybridViewSpec, onNearEnd: Callback<() -> Unit>) {
    val root = androidView(view) ?: return
    val list = firstScrollable(root) as? RecyclerView ?: return
    var wasNear = false
    var lastRange = -1
    list.addOnScrollListener(object : RecyclerView.OnScrollListener() {
      override fun onScrolled(recyclerView: RecyclerView, dx: Int, dy: Int) {
        val extent = recyclerView.computeVerticalScrollExtent()
        val range = recyclerView.computeVerticalScrollRange()
        if (extent <= 0 || range <= 0) return
        val remaining = range - recyclerView.computeVerticalScrollOffset() - extent
        val near = remaining < extent
        if (near && (!wasNear || range != lastRange)) {
          lastRange = range
          handler.post { onNearEnd() }
        }
        wasNear = near
      }
    })
  }

  override fun enablePaging(view: HybridViewSpec, onPageChanged: Callback<(page: Double) -> Unit>) {
    val root = androidView(view) ?: return
    val list = firstScrollable(root) as? RecyclerView ?: return
    val snapHelper = PagerSnapHelper()
    snapHelper.attachToRecyclerView(list)
    var page = 0
    list.addOnScrollListener(object : RecyclerView.OnScrollListener() {
      override fun onScrolled(recyclerView: RecyclerView, dx: Int, dy: Int) {
        val width = recyclerView.width
        if (width <= 0) return
        val offset = recyclerView.computeHorizontalScrollOffset()
        val next = Math.round(offset.toFloat() / width.toFloat()).coerceAtLeast(0)
        if (next != page) {
          page = next
          handler.post { onPageChanged(next.toDouble()) }
        }
      }
    })
  }

  override fun openBrowser(url: String) {
    handler.post {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
      AndroidHost.activity.startActivity(intent)
    }
  }

  override fun showAlert(message: String) {
    handler.post {
      AlertDialog.Builder(AndroidHost.activity)
        .setMessage(message)
        .setPositiveButton("OK", null)
        .show()
    }
  }

  private fun androidView(view: HybridViewSpec): View? {
    return (view as? NativeView)?.nativeState?.view
  }

  private fun firstScrollable(root: View): View? {
    if (root is RecyclerView || root is android.widget.ScrollView || root is android.widget.HorizontalScrollView) return root
    val queue = ArrayDeque<View>()
    queue.add(root)
    while (queue.isNotEmpty()) {
      val next = queue.removeFirst()
      if (next !== root && (next is RecyclerView || next is android.widget.ScrollView || next is android.widget.HorizontalScrollView)) {
        return next
      }
      if (next is ViewGroup) {
        for (index in 0 until next.childCount) queue.add(next.getChildAt(index))
      }
    }
    return null
  }

  companion object : HybridShopNativeSpec.Companion {
    override fun constructor() = HybridShopNative()
  }
}
