package com.offlinemap

import android.content.res.AssetFileDescriptor
import android.net.Uri
import android.os.CancellationSignal
import android.system.Os
import android.system.OsConstants
import android.util.Base64
import android.util.Log
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

class OfflineArchiveInfo(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private class Info(val promise: Promise) {
    val finished = AtomicBoolean(false)
    val cancellation = CancellationSignal()
    val document = AtomicReference<AssetFileDescriptor?>()
    val connection = AtomicReference<HttpURLConnection?>()

    fun close() {
      cancellation.cancel()
      connection.getAndSet(null)?.disconnect()
      try {
        document.getAndSet(null)?.close()
      } catch (error: java.io.IOException) {
        Log.w("OfflineArchiveInfo", "Unable to release document access.", error)
      }
    }
  }

  private val executor = Executors.newFixedThreadPool(2)
  private val infos = ConcurrentHashMap<String, Info>()
  override fun getName() = "OfflineArchiveInfo"

  private fun header(input: InputStream): ByteArray {
    val bytes = ByteArray(127)
    var count = 0
    while (count < bytes.size) {
      val n = input.read(bytes, count, bytes.size - count)
      require(n != -1) { "Archive is shorter than the PMTiles header." }
      count += n
    }
    return bytes
  }

  @ReactMethod
  fun getInfo(location: String, id: String, promise: Promise) {
    val info = Info(promise)
    infos[id] = info
    executor.execute {
      try {
        info.cancellation.throwIfCanceled()
        val uri = Uri.parse(location)
        var nativeUrl = location
        val bytes = when (uri.scheme) {
          "file" -> FileInputStream(requireNotNull(uri.path)).use { header(it) }
          "content" -> {
            val descriptor = reactApplicationContext.contentResolver.openAssetFileDescriptor(uri, "r", info.cancellation)
              ?: throw IllegalStateException("Unable to open document. Select it with read permission.")
            info.document.set(descriptor)
            require(descriptor.startOffset == 0L) { "Document must expose a standalone, seekable archive." }
            try {
              Os.lseek(descriptor.fileDescriptor, 0, OsConstants.SEEK_SET)
            } catch (error: android.system.ErrnoException) {
              throw IllegalStateException("Document provider must support seeking; no archive-copy fallback is used.", error)
            }
            // Keep this descriptor open while MapLibre accesses the same file directly.
            nativeUrl = "file:///proc/self/fd/${descriptor.parcelFileDescriptor.fd}"
            FileInputStream(nativeUrl.removePrefix("file://")).use { header(it) }
          }
          "http", "https" -> {
            val connection = URL(location).openConnection() as HttpURLConnection
            info.connection.set(connection)
            connection.connectTimeout = 2500
            connection.readTimeout = 2500
            connection.setRequestProperty("Range", "bytes=0-126")
            connection.setRequestProperty("Accept-Encoding", "identity")
            require(connection.responseCode == 206) { "Archive URL must support HTTP Range (206); no full download is performed." }
            val range = Regex("^bytes 0-126/(\\d+)$").matchEntire(connection.getHeaderField("Content-Range") ?: "")
            require(range != null && range.groupValues[1].toLong() >= 127) { "Invalid archive Content-Range." }
            val encoding = connection.getHeaderField("Content-Encoding")
            require(encoding == null || encoding.equals("identity", true)) { "Compressed HTTP ranges are unsupported." }
            connection.inputStream.use { header(it) }
          }
          "app" -> {
            val filename = requireNotNull(uri.lastPathSegment) { "Missing bundled archive filename." }
            require(filename == File(filename).name) { "Bundled archive filename must not contain a path." }
            val privateFile = File(reactApplicationContext.filesDir, "offline-map/$filename")
            val file = if (privateFile.isFile) {
              privateFile
            } else {
              val assetFile = File(reactApplicationContext.filesDir, "offline-map/$filename")
              reactApplicationContext.assets.open(filename).use { input ->
                assetFile.parentFile?.mkdirs()
                assetFile.outputStream().use { output -> input.copyTo(output) }
              }
              assetFile
            }
            nativeUrl = "file://${file.absolutePath}"
            FileInputStream(file).use { header(it) }
          }
          else -> throw IllegalArgumentException("Unsupported archive URI.")
        }
        info.cancellation.throwIfCanceled()
        val result = Arguments.createMap().apply {
          putString("url", nativeUrl)
          putString("header", Base64.encodeToString(bytes, Base64.NO_WRAP))
        }
        if (info.finished.compareAndSet(false, true)) promise.resolve(result)
      } catch (error: Exception) {
        info.close()
        infos.remove(id, info)
        if (info.finished.compareAndSet(false, true)) promise.reject("E_ARCHIVE_INFO", error.message, error)
      } finally {
        info.connection.getAndSet(null)?.disconnect()
      }
    }
  }

  @ReactMethod
  fun release(id: String) {
    infos.remove(id)?.let { info ->
      info.close()
      if (info.finished.compareAndSet(false, true)) info.promise.reject("E_ABORT", "Archive preparation cancelled.")
    }
  }

  override fun invalidate() {
    infos.keys.toList().forEach { release(it) }
    executor.shutdownNow()
    super.invalidate()
  }
}

class OfflineArchiveInfoPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(OfflineArchiveInfo(reactContext))
  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
