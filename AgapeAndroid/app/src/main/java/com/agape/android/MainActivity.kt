package com.agape.android

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets
import java.time.LocalDate
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingMicRequest: PermissionRequest? = null
    private var pendingBackup: ByteArray? = null
    private var splash: View? = null

    companion object {
        private const val LOCAL_HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://appassets.androidplatform.net/assets/www/index.html"
        private const val REQUEST_MICROPHONE = 4101
        private const val REQUEST_IMPORT_BACKUP = 4102
        private const val REQUEST_EXPORT_BACKUP = 4103
        private const val COLOR_FOREST = 0xFF173D32.toInt()
        private const val COLOR_CREAM = 0xFFF5F6EF.toInt()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = COLOR_FOREST
        window.navigationBarColor = COLOR_CREAM
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)

        webView = WebView(this).apply {
            setBackgroundColor(COLOR_CREAM)
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mediaPlaybackRequiresUserGesture = false
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.safeBrowsingEnabled = true
            settings.userAgentString = settings.userAgentString + " AgapeAndroid/1.0"
            addJavascriptInterface(AgapeBridge(), "AgapeAndroid")
            webViewClient = AgapeWebViewClient()
            webChromeClient = AgapeChromeClient()
            setDownloadListener { _, _, _, _, _ ->
                Toast.makeText(this@MainActivity, "Usá Configuración → Exportar copia de seguridad.", Toast.LENGTH_LONG).show()
            }
        }

        val root = FrameLayout(this).apply {
            setBackgroundColor(COLOR_CREAM)
            addView(webView, FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            ))
        }
        splash = createSplashView()
        root.addView(splash, FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ))
        setContentView(root)
        webView.loadUrl(START_URL)
    }

    private fun createSplashView(): View {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(COLOR_CREAM)
            setPadding(32, 32, 32, 32)
        }
        val title = TextView(this).apply {
            text = "Agapé"
            textSize = 38f
            setTextColor(COLOR_FOREST)
            typeface = android.graphics.Typeface.create("serif", android.graphics.Typeface.NORMAL)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "BIBLIA  ·  DIARIO ESPIRITUAL"
            textSize = 10f
            letterSpacing = 0.18f
            setTextColor(0xFF718277.toInt())
            gravity = Gravity.CENTER
        }
        val progress = ProgressBar(this).apply {
            isIndeterminate = true
            indeterminateTintList = android.content.res.ColorStateList.valueOf(COLOR_FOREST)
        }
        container.addView(title)
        container.addView(subtitle, LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = 8 })
        container.addView(progress, LinearLayout.LayoutParams(44, 44).apply { topMargin = 28 })
        return container
    }

    private inner class AgapeWebViewClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
            val uri = request?.url ?: return null
            if (uri.host == LOCAL_HOST && uri.path?.startsWith("/assets/") == true) {
                return serveBundledAsset(uri)
            }
            return super.shouldInterceptRequest(view, request)
        }

        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
            val uri = request?.url ?: return false
            if (uri.host == LOCAL_HOST && uri.scheme == "https") return false
            if (uri.host == "esbiblia.net" && uri.scheme == "https") return false
            return try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                true
            } catch (_: Exception) {
                Toast.makeText(this@MainActivity, "No se pudo abrir el enlace.", Toast.LENGTH_SHORT).show()
                true
            }
        }

        override fun onPageFinished(view: WebView?, url: String?) {
            splash?.visibility = View.GONE
            webView.visibility = View.VISIBLE
            super.onPageFinished(view, url)
        }

        override fun onReceivedSslError(
            view: WebView?,
            handler: android.webkit.SslErrorHandler?,
            error: android.net.http.SslError?
        ) {
            handler?.cancel()
        }
    }

    private fun serveBundledAsset(uri: Uri): WebResourceResponse {
        val path = (uri.path ?: "").removePrefix("/assets/")
        if (path.isBlank() || path.contains("..") || path.startsWith("/")) {
            return errorResponse(404, "Not found")
        }
        return try {
            val stream = assets.open(path)
            val mime = mimeType(path)
            WebResourceResponse(mime, "UTF-8", 200, "OK", mapOf(
                "Cache-Control" to "no-cache",
                "X-Content-Type-Options" to "nosniff"
            ), stream)
        } catch (_: Exception) {
            errorResponse(404, "Not found")
        }
    }

    private fun errorResponse(status: Int, message: String): WebResourceResponse {
        return WebResourceResponse(
            "text/plain",
            "UTF-8",
            status,
            message,
            mapOf("Cache-Control" to "no-store"),
            ByteArrayInputStream(message.toByteArray(StandardCharsets.UTF_8))
        )
    }

    private fun mimeType(path: String): String = when (path.substringAfterLast('.', "").lowercase(Locale.ROOT)) {
        "html", "htm" -> "text/html"
        "css" -> "text/css"
        "js" -> "application/javascript"
        "json" -> "application/json"
        "svg" -> "image/svg+xml"
        "xml" -> "application/xml"
        "webmanifest" -> "application/manifest+json"
        "png" -> "image/png"
        "jpg", "jpeg" -> "image/jpeg"
        "webp" -> "image/webp"
        else -> "application/octet-stream"
    }

    private inner class AgapeChromeClient : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest) {
            runOnUiThread {
                val host = request.origin.host
                val wantsMic = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (host != LOCAL_HOST || !wantsMic) {
                    request.deny()
                    return@runOnUiThread
                }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    pendingMicRequest?.deny()
                    pendingMicRequest = request
                    requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQUEST_MICROPHONE)
                }
            }
        }

        override fun onShowFileChooser(
            view: WebView?,
            filePathCallback: ValueCallback<Array<Uri>>?,
            fileChooserParams: FileChooserParams?
        ): Boolean {
            this@MainActivity.fileChooserCallback?.onReceiveValue(null)
            this@MainActivity.fileChooserCallback = filePathCallback
            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/json", "text/json", "application/octet-stream"))
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            return try {
                startActivityForResult(intent, REQUEST_IMPORT_BACKUP)
                true
            } catch (_: Exception) {
                this@MainActivity.fileChooserCallback = null
                filePathCallback?.onReceiveValue(null)
                Toast.makeText(this@MainActivity, "No se pudo abrir el selector de archivos.", Toast.LENGTH_LONG).show()
                false
            }
        }
    }

    private inner class AgapeBridge {
        @JavascriptInterface
        fun saveBackup(json: String) {
            runOnUiThread {
                pendingBackup = json.toByteArray(StandardCharsets.UTF_8)
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                    putExtra(Intent.EXTRA_TITLE, "agape-respaldo-${LocalDate.now()}.json")
                }
                try {
                    startActivityForResult(intent, REQUEST_EXPORT_BACKUP)
                } catch (_: Exception) {
                    pendingBackup = null
                    Toast.makeText(this@MainActivity, "No se pudo abrir el selector para guardar.", Toast.LENGTH_LONG).show()
                }
            }
        }

        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                clipboard.setPrimaryClip(ClipData.newPlainText("Agapé", text))
            }
        }

        @JavascriptInterface
        fun fetchJson(urlText: String): String {
            return try {
                val uri = Uri.parse(urlText)
                if (uri.scheme != "https" || uri.host != "esbiblia.net" || !uri.path.orEmpty().startsWith("/api/")) {
                    throw IllegalArgumentException("Solo se permite consultar la API segura de esBiblia.")
                }
                val connection = (URL(urlText).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 5000
                    readTimeout = 8000
                    instanceFollowRedirects = true
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("User-Agent", "AgapeAndroid/1.0")
                }
                try {
                    val status = connection.responseCode
                    if (connection.url.host !in setOf("esbiblia.net", "www.esbiblia.net")) {
                        throw IllegalStateException("La API redirigió a un dominio no permitido.")
                    }
                    if (status !in 200..299) {
                        throw IllegalStateException("La API respondió HTTP $status.")
                    }
                    val bytes = connection.inputStream.use { input ->
                        val out = ByteArrayOutputStream()
                        val buffer = ByteArray(8192)
                        var total = 0
                        while (true) {
                            val count = input.read(buffer)
                            if (count < 0) break
                            total += count
                            if (total > 8 * 1024 * 1024) throw IllegalStateException("La respuesta de la API es demasiado grande.")
                            out.write(buffer, 0, count)
                        }
                        out.toByteArray()
                    }
                    String(bytes, StandardCharsets.UTF_8)
                } finally {
                    connection.disconnect()
                }
            } catch (error: Exception) {
                JSONObject().put("__agapeError", error.message ?: "No se pudo conectar con esBiblia.").toString()
            }
        }
    }

    @Deprecated("Android activity result API kept for compatibility with the WebView file picker")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQUEST_IMPORT_BACKUP -> {
                val callback = fileChooserCallback
                fileChooserCallback = null
                val result = if (resultCode == Activity.RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
                callback?.onReceiveValue(result)
            }
            REQUEST_EXPORT_BACKUP -> {
                val bytes = pendingBackup
                pendingBackup = null
                val uri = if (resultCode == Activity.RESULT_OK) data?.data else null
                if (uri != null && bytes != null) {
                    try {
                        contentResolver.openOutputStream(uri, "w")?.use { it.write(bytes) }
                        Toast.makeText(this, "Copia de seguridad guardada.", Toast.LENGTH_LONG).show()
                    } catch (_: Exception) {
                        Toast.makeText(this, "No se pudo escribir el archivo de respaldo.", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    @Deprecated("Runtime permission callback used by WebChromeClient")
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_MICROPHONE) {
            val request = pendingMicRequest
            pendingMicRequest = null
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                request?.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            } else {
                request?.deny()
                Toast.makeText(this, "Agapé necesita permiso de micrófono para grabar audio.", Toast.LENGTH_LONG).show()
            }
        }
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (!::webView.isInitialized || isFinishing) {
            finish()
            return
        }
        webView.evaluateJavascript("window.AgapeAndroidBack ? window.AgapeAndroidBack() : false") { result ->
            if (result != "true") finish()
        }
    }

    override fun onPause() {
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.removeJavascriptInterface("AgapeAndroid")
            webView.destroy()
        }
        pendingMicRequest?.deny()
        pendingMicRequest = null
        fileChooserCallback?.onReceiveValue(null)
        fileChooserCallback = null
        super.onDestroy()
    }
}
