package com.shabnam.ai

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.ai.edge.litertlm.Backend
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
    private val cacheDirectory = File(context.cacheDir, "shabnam-litert-cache")
    private val worker: ExecutorService = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())

    @Volatile private var engine: Engine? = null
    @Volatile private var conversation: Conversation? = null
    @Volatile var isReady: Boolean = false
        private set

    fun hasModel(): Boolean = modelFile.isFile && modelFile.length() >= MIN_MODEL_BYTES

    fun load(callback: Callback) {
        worker.execute {
            var candidateEngine: Engine? = null
            var candidateConversation: Conversation? = null
            try {
                if (!hasModel()) {
                    error("Compatible .litertlm model is missing or incomplete. Import the official Gemma 3 1B LiteRT-LM file again.")
                }
                if (isReady && engine != null && conversation != null) {
                    main.post { callback.onReady() }
                    return@execute
                }

                cacheDirectory.mkdirs()
                val createdEngine = Engine(
                    EngineConfig(
                        modelPath = modelFile.absolutePath,
                        backend = Backend.CPU(),
                        cacheDir = cacheDirectory.absolutePath
                    )
                )
                candidateEngine = createdEngine
                createdEngine.initialize()

                candidateConversation = createdEngine.createConversation(
                    ConversationConfig(
                        systemInstruction = Contents.of(
                            "You are Shabnam, a helpful personal AI assistant. " +
                            "Reply naturally and respectfully. Prefer simple Hindi or Hinglish " +
                            "when the user writes Hindi or Hinglish; use English when they do. " +
                            "Answer the actual question instead of repeating it. " +
                            "Use simple language and be honest when you do not know something."
                        )
                    )
                )

                engine = createdEngine
                conversation = candidateConversation
                isReady = true
                main.post { callback.onReady() }
            } catch (error: Exception) {
                isReady = false
                try { candidateConversation?.close() } catch (_: Exception) {}
                try { candidateEngine?.close() } catch (_: Exception) {}
                conversation = null
                engine = null
                main.post {
                    callback.onError(error.message ?: "Offline model could not be loaded.")
                }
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
                    main.post { callback.onError("Offline Brain ready nahi hai. Pehle model load karo.") }
                    return@execute
                }

                val response = activeConversation.sendMessage(prompt)
                val answer = response.toString().trim()
                if (answer.isEmpty()) {
                    error("Gemma ne khaali jawab diya. Ek baar phir poochho.")
                }
                main.post { callback.onReply(answer) }
            } catch (error: Exception) {
                main.post {
                    callback.onError(error.message ?: "Offline reply failed.")
                }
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

    companion object {
        // Gemma 3 1B int4 LiteRT-LM model is approximately 584 MB.
        private const val MIN_MODEL_BYTES = 100L * 1024L * 1024L
    }
}
