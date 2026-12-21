package com.shabnam.ai

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * On-device Shabnam brain. The .litertlm model is imported by the user
 * into app-private storage; model weights are not bundled in the APK.
 */
class OfflineBrain(context: Context) {
    interface Callback {
        fun onReady()
        fun onReply(text: String)
        fun onError(message: String)
    }

    private val modelFile = File(File(context.filesDir, "models"), "shabnam-gemma3-1b-it.litertlm")
    private val worker: ExecutorService = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var engine: Engine? = null
    @Volatile private var conversation: Conversation? = null
    @Volatile var isReady: Boolean = false
        private set

    fun hasModel(): Boolean = modelFile.isFile && modelFile.length() > 0L

    fun load(callback: Callback) {
        worker.execute {
            try {
                if (!hasModel()) error("Offline model is not imported.")
                if (isReady) {
                    main.post { callback.onReady() }
                    return@execute
                }
                val newEngine = Engine(
                    EngineConfig(
                        modelPath = modelFile.absolutePath,
                        cacheDir = File(modelFile.parentFile, "litert-cache").absolutePath
                    )
                )
                newEngine.initialize()
                val newConversation = newEngine.createConversation(
                    ConversationConfig(
                        systemInstruction = Contents.of(
                            "You are Shabnam, a helpful personal AI assistant. " +
                            "Reply naturally and respectfully. Prefer Hindi when the user writes Hindi. " +
                            "Use simple language and be honest when you do not know something."
                        )
                    )
                )
                engine = newEngine
                conversation = newConversation
                isReady = true
                main.post { callback.onReady() }
            } catch (error: Exception) {
                isReady = false
                try { conversation?.close() } catch (_: Exception) {}
                try { engine?.close() } catch (_: Exception) {}
                conversation = null
                engine = null
                main.post { callback.onError(error.message ?: "Offline model could not be loaded.") }
            }
        }
    }

    fun send(message: String, callback: Callback) {
        val prompt = message.trim()
        if (prompt.isEmpty()) return
        worker.execute {
            try {
                val activeConversation = conversation
                if (!isReady || activeConversation == null) {
                    main.post { callback.onError("Offline Brain ready nahi hai. Model load karo.") }
                    return@execute
                }
                val response = activeConversation.sendMessage(prompt)
                main.post { callback.onReply(response.toString()) }
            } catch (error: Exception) {
                main.post { callback.onError(error.message ?: "Offline reply failed.") }
            }
        }
    }

    fun close() {
        worker.execute {
            isReady = false
            try { conversation?.close() } catch (_: Exception) {}
            conversation = null
            try { engine?.close() } catch (_: Exception) {}
            engine = null
            worker.shutdown()
        }
    }
}
