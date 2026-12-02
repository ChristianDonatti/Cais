package com.christian.cais

import android.content.Intent
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

// Recebe links do "Compartilhar" de outros apps e entrega para o Flutter.
class MainActivity : FlutterActivity() {
    private var channel: MethodChannel? = null
    private var pending: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        pending = extract(intent)
        super.onCreate(savedInstanceState)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "cais/share")
        channel?.setMethodCallHandler { call, result ->
            if (call.method == "getInitialShare") {
                result.success(pending)
                pending = null
            } else {
                result.notImplemented()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val text = extract(intent) ?: return
        channel?.invokeMethod("onShare", text)
    }

    private fun extract(i: Intent?): String? {
        if (i == null || i.action != Intent.ACTION_SEND) return null
        val text = i.getStringExtra(Intent.EXTRA_TEXT) ?: return null
        val subject = i.getStringExtra(Intent.EXTRA_SUBJECT)
        return if (subject != null && !text.contains(subject)) subject + "\n" + text else text
    }
}
