package com.shabnam.ai

import android.content.Context
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * On-device Shabnam brain.
 *
 * The model file is kept in app-private storage and is never bundled into the APK.
 * Call load() only after a valid .litertlm file has been downloaded.
 */
class OfflineBrain(context: Context) {
    interface Callback {
        fun onReady()
        fun onReply(text: String)
        fun onError(message: String)
    }

    private val modelFile = File(
        File(context.filesDir, "models"),
        "shabnam-gemma3-1b-it.litertlm"
    )
    private val worker: ExecutorService = Executors.newSingleThreadExecutor()
    @Volatile private var engine: Engine? = null
    @Volatile private var conversation: Conversation? = null
    @Volatile var isReady: Boolean = false
        private set

    fun modelPath(): String = modelFile.absolutePath
    fun hasModel(): Boolean = modelFile.isFile && modelFile.length() > 0L

    fun load(callback: Callback) {
        worker.execute {
            try {
                if (!hasModel()) {
                    callback.onError("Offline model is not downloaded yet.")
                    return@execute
                }
                if (isReady) {
                    callback.onReady()
                    return@execute
                }

                val newEngine = Engine(EngineConfig(modelPath = modelFile.absolutePath))
                newEngine.initialize()
                val newConversation = newEngine.createConversation(
                    ConversationConfig(
                        systemInstruction = Contents.of(
                            "You are Shabnam, a helpful personal AI assistant. " +
                                "Reply naturally and respectfully. Prefer Hindi when the user writes Hindi, " +
                                "and use simple language. Be honest when you do not know something."
                        )
                    )
                )
                engine = newEngine
                conversation = newConversation
                isReady = true
                callback.onReady()
            } catch (error: Exception) {
                isReady = false
                try { conversation?.close() } catch (_: Exception) {}
                try { engine?.close() } catch (_: Exception) {}
                conversation = null
                engine = null
                callback.onError(error.message ?: "Offline model could not be loaded.")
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
                    callback.onError("Offline brain is not ready. Download and load the model first.")
                    return@execute
                }
                val response = activeConversation.sendMessage(prompt)
                callback.onReply(response.toString())
            } catch (error: Exception) {
                callback.onError(error.message ?: "Offline reply failed.")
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
        }
    }
}
