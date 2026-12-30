package com.shabnam.ai

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.view.View
import android.webkit.PermissionRequest
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var status: TextView
    private lateinit var offlineStatus: TextView
    private lateinit var offlineReply: TextView
    private lateinit var offlineInput: EditText
    private lateinit var trainedModelStatus: TextView
    private var offlineBrain: OfflineBrain? = null
    private var trainedWordModel: WordModelRuntime? = null
    private val fileWorker = Executors.newSingleThreadExecutor()
    private var webPageReady = false
    private var pendingWake = false
    private var pendingWakeCommand = ""

    private val wakeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == WakePhraseService.ACTION_WAKE_DETECTED) {
                pendingWakeCommand = intent.getStringExtra(WakePhraseService.EXTRA_COMMAND).orEmpty()
                pendingWake = true
                status.text = "Hello Shabnam detected"
                activateWakeInWebView()
            }
        }
    }

    private inner class ShabnamJavascriptBridge {
        @JavascriptInterface
        fun askOffline(message: String, requestId: String) {
            runOnUiThread {
                val brain = offlineBrain
                if (brain == null || !brain.isReady) {
                    sendOfflineResult(requestId, false, "Offline model abhi ready nahi hai. Brain panel mein model import/load karo.")
                    return@runOnUiThread
                }
                brain.send(message, object : OfflineBrain.Callback {
                    override fun onReady() {}
                    override fun onReply(text: String) {
                        sendOfflineResult(requestId, true, text)
                    }
                    override fun onError(message: String) {
                        sendOfflineResult(requestId, false, message)
                    }
                })
            }
        }
    }

    private fun sendOfflineResult(requestId: String, success: Boolean, message: String) {
        val id = org.json.JSONObject.quote(requestId)
        val value = org.json.JSONObject.quote(message)
        webView.evaluateJavascript(
            "window.__shabnamOfflineResult && window.__shabnamOfflineResult($id, $success, $value);",
            null
        )
    }

    private fun loadOfflineBrainIfAvailable() {
        fileWorker.execute {
            val loaded = runCatching { WordModelRuntime.loadFromAssets(assets) }
            runOnUiThread {
                trainedWordModel = loaded.getOrNull()
                trainedModelStatus.text = if (trainedWordModel != null) {
                    "Trained word model: APK asset loaded · experimental next-word predictor only."
                } else {
                    "Trained word model unavailable: ${loaded.exceptionOrNull()?.message ?: "asset missing"}"
                }
            }
        }

        val brain = OfflineBrain(this)
        offlineBrain = brain
        offlineStatus.text = "Shabnam ka local brain taiyar ho raha hai…"
        brain.load(object : OfflineBrain.Callback {
            override fun onReady() {
                offlineStatus.text = "Shabnam ka apna local Brain ready hai. Internet ke bina bhi basic chat chalegi."
            }
            override fun onReply(text: String) {}
            override fun onError(message: String) {
                offlineStatus.text = "Offline model load error: $message"
            }
        })
    }

    private fun activateWakeInWebView() {
        if (!webPageReady || !pendingWake) return
        pendingWake = false
        val command = pendingWakeCommand
        pendingWakeCommand = ""
        val commandJs = if (command.isNotBlank()) {
            "document.getElementById('messageInput').value=" + org.json.JSONObject.quote(command) + ";document.getElementById('chatForm').requestSubmit();"
        } else {
            // Speak a short acknowledgement first, then open the browser microphone.
            "const u=new SpeechSynthesisUtterance('Haan, main sun rahi hoon. Boliye.');" +
            "u.lang='hi-IN';u.onend=()=>document.getElementById('micButton')?.click();" +
            "window.speechSynthesis.cancel();window.speechSynthesis.speak(u);"
        }
        webView.evaluateJavascript(
            "document.querySelector('[data-mode=voice]')?.click();" +
            "document.getElementById('voiceStatus').textContent='Hello Shabnam detected. Ab bolo.';" + commandJs,
            null
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.rgb(8, 13, 24)
        window.navigationBarColor = Color.rgb(8, 13, 24)
        window.decorView.systemUiVisibility = 0

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(8, 13, 24))
            setPadding(dp(12), dp(5), dp(12), 0)
        }
        status = TextView(this).apply {
            text = "SHABNAM AI  ·  ANDROID"
            textSize = 13f
            setTextColor(Color.rgb(169, 183, 204))
            letterSpacing = 0.06f
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(2), dp(4), dp(5))
        }

        val wakeControls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 0, 0, dp(7))
        }
        fun styleWakeButton(button: Button, highlighted: Boolean = false) {
            button.isAllCaps = false
            button.textSize = 13f
            button.setTextColor(if (highlighted) Color.rgb(8, 20, 32) else Color.rgb(220, 232, 247))
            button.background = GradientDrawable().apply {
                setColor(if (highlighted) Color.rgb(105, 225, 205) else Color.rgb(22, 34, 53))
                cornerRadius = dp(13).toFloat()
                setStroke(dp(1), if (highlighted) Color.rgb(105, 225, 205) else Color.rgb(48, 65, 89))
            }
            button.minHeight = dp(48)
            button.setPadding(dp(7), dp(5), dp(7), dp(5))
            button.stateListAnimator = null
        }
        val start = Button(this).apply {
            text = "Start listening"
            styleWakeButton(this, true)
            setOnClickListener { requestAndStartListening() }
        }
        val stop = Button(this).apply {
            text = "Stop"
            styleWakeButton(this)
            setOnClickListener {
                stopService(Intent(this@MainActivity, WakePhraseService::class.java))
                status.text = "Wake listening stopped"
            }
        }
        val brainButton = Button(this).apply {
            text = "Brain"
            styleWakeButton(this)
        }
        fun buttonParams(weight: Float) = LinearLayout.LayoutParams(0, dp(48), weight).apply {
            marginEnd = dp(6)
        }
        wakeControls.addView(start, buttonParams(1.35f))
        wakeControls.addView(stop, buttonParams(0.75f))
        wakeControls.addView(brainButton, LinearLayout.LayoutParams(0, dp(48), 0.8f))

        val offlinePanel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(12, 6, 12, 8)
        }
        val offlineTitle = TextView(this).apply {
            text = "Shabnam · Offline Brain"
            textSize = 18f
            setPadding(4, 6, 4, 4)
        }
        offlineStatus = TextView(this).apply {
            text = "Shabnam ka apna local brain — kisi external AI model ki zaroorat nahi."
            setPadding(4, 4, 4, 4)
        }
        trainedModelStatus = TextView(this).apply {
            text = "Trained word model: loading from this APK…"
            setPadding(4, 4, 4, 4)
        }
        offlineInput = EditText(this).apply {
            hint = "Offline Shabnam se baat karo"
            minLines = 1
            maxLines = 3
        }
        val testTrainedModelButton = Button(this).apply {
            text = "Test trained word model"
            setOnClickListener { testTrainedWordModel() }
        }
        val sendButton = Button(this).apply {
            text = "Send to Offline Brain"
            setOnClickListener { sendOfflineMessage() }
        }
        offlineReply = TextView(this).apply {
            text = "Offline replies will appear here."
            setPadding(4, 6, 4, 6)
        }
        offlinePanel.addView(offlineTitle)
        offlinePanel.addView(offlineStatus)
        offlinePanel.addView(trainedModelStatus)
        offlinePanel.addView(offlineInput)
        offlinePanel.addView(testTrainedModelButton)
        offlinePanel.addView(sendButton)
        offlinePanel.addView(offlineReply)
        brainButton.setOnClickListener {
            val panelScroll = ScrollView(this).apply {
                addView(offlinePanel)
            }
            AlertDialog.Builder(this)
                .setTitle("Shabnam · Offline Brain")
                .setView(panelScroll)
                .setNegativeButton("Close", null)
                .show()
        }

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    webPageReady = true
                    activateWakeInWebView()
                }
            }
            addJavascriptInterface(ShabnamJavascriptBridge(), "ShabnamNative")
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest) {
                    val trustedOrigin = request.origin.host == "shabnam-ai-gamma.vercel.app" &&
                        request.origin.scheme == "https"
                    val asksOnlyForMicrophone = request.resources.isNotEmpty() &&
                        request.resources.all { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                    if (trustedOrigin && asksOnlyForMicrophone &&
                        checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                    ) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        request.deny()
                    }
                }
            }
        }

        root.addView(status)
        root.addView(wakeControls)
        root.addView(webView, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
        loadOfflineBrainIfAvailable()
        webView.loadUrl("https://shabnam-ai-gamma.vercel.app/")

        val filter = IntentFilter(WakePhraseService.ACTION_WAKE_DETECTED)
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(wakeReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(wakeReceiver, filter)
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density + 0.5f).toInt()

    private fun testTrainedWordModel() {
        val prompt = offlineInput.text.toString().trim()
        val model = trainedWordModel
        if (model == null) {
            offlineReply.text = "Trained model abhi load nahi hua. APK asset status check karo."
            return
        }
        offlineReply.text = "Trained model ka local test chal raha hai…"
        fileWorker.execute {
            val result = runCatching { model.generate(prompt = prompt, maxNewTokens = 20) }
            runOnUiThread {
                offlineReply.text = result.fold(
                    onSuccess = { "Experimental word-model output (semantic answer nahi):\n$it" },
                    onFailure = { "Model test error: ${it.message}" }
                )
            }
        }
    }

    private fun sendOfflineMessage() {
        val prompt = offlineInput.text.toString().trim()
        if (prompt.isEmpty()) return
        offlineReply.text = "Shabnam soch rahi hai…"
        offlineBrain?.send(prompt, object : OfflineBrain.Callback {
            override fun onReady() {}
            override fun onReply(text: String) {
                offlineReply.text = text
            }
            override fun onError(message: String) {
                offlineReply.text = message
            }
        }) ?: run {
            offlineReply.text = "Shabnam ka local Core abhi ready nahi hai. App ko dobara kholkar try karo."
        }
    }

    private fun requestAndStartListening() {
        val needed = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        val missing = needed.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
        if (missing.isNotEmpty()) {
            requestPermissions(missing.toTypedArray(), 41)
            return
        }
        startWakeService()
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 41 && grantResults.isNotEmpty() &&
            grantResults[0] == PackageManager.PERMISSION_GRANTED
        ) {
            startWakeService()
        } else {
            status.text = "Microphone permission is required for wake listening"
        }
    }

    private fun startWakeService() {
        val intent = Intent(this, WakePhraseService::class.java)
            .putExtra(WakePhraseService.EXTRA_PHRASE, "Hello Shabnam")
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
        status.text = "Wake phrase listening active · notification stays visible"
    }

    override fun onDestroy() {
        try { unregisterReceiver(wakeReceiver) } catch (_: Exception) {}
        offlineBrain?.close()
        fileWorker.shutdown()
        webView.destroy()
        super.onDestroy()
    }

}
