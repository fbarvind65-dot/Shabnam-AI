package com.shabnam.ai

import android.Manifest
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var status: TextView

    private val wakeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == WakePhraseService.ACTION_WAKE_DETECTED) {
                val command = intent.getStringExtra(WakePhraseService.EXTRA_COMMAND).orEmpty()
                status.text = "Wake phrase detected — Voice Chat ready"
                val commandJs = if (command.isNotBlank()) {
                    "document.getElementById('messageInput').value=" + org.json.JSONObject.quote(command) + ";document.getElementById('chatForm').requestSubmit();"
                } else ""
                webView.evaluateJavascript(
                    "document.querySelector('[data-mode=voice]')?.click();" +
                    "document.getElementById('voiceStatus').textContent='Hello Shabnam detected. Voice Chat ready.';" + commandJs,
                    null
                )
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        status = TextView(this).apply {
            text = "Shabnam AI · Android"
            textSize = 14f
            setPadding(16, 10, 16, 10)
        }
        val controls = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val start = Button(this).apply {
            text = "Start wake listening"
            setOnClickListener { requestAndStartListening() }
        }
        val stop = Button(this).apply {
            text = "Stop"
            setOnClickListener {
                stopService(Intent(this@MainActivity, WakePhraseService::class.java))
                status.text = "Wake listening stopped"
            }
        }
        controls.addView(start, LinearLayout.LayoutParams(0, -2, 2f))
        controls.addView(stop, LinearLayout.LayoutParams(0, -2, 1f))

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = WebViewClient()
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
            loadUrl("https://shabnam-ai-gamma.vercel.app/")
        }

        root.addView(status)
        root.addView(controls)
        root.addView(webView, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)

        val filter = IntentFilter(WakePhraseService.ACTION_WAKE_DETECTED)
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(wakeReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(wakeReceiver, filter)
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
        try {
            unregisterReceiver(wakeReceiver)
        } catch (_: Exception) {
        }
        webView.destroy()
        super.onDestroy()
    }
}
