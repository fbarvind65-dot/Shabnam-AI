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

    @Volatile private var replyLanguage: String = "AUTO"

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
                            "तुम्हारा नाम शबनम है। तुम एक मददगार निजी AI सहायक हो। " +
                            "उपयोगकर्ता जिस भाषा में बात करे, उसी भाषा में जवाब दो। " +
                            "हिंदी या हिंग्लिश में बात होने पर सरल, साफ हिंदी में देवनागरी लिपि का प्रयोग करो। " +
                            "जब उपयोगकर्ता हिंदी में जवाब माँगे, तब अंग्रेज़ी वाक्य बिल्कुल मत लिखो। " +
                            "सवाल का सीधा जवाब दो, सवाल को दोहराओ मत। अनजान बात पर ईमानदारी से बताओ।"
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

                // Keep an explicit language choice for the current offline conversation.
                val normalized = prompt.lowercase(java.util.Locale.ROOT)
                if (normalized.contains("hindi me bolo") || normalized.contains("hindi mein bolo") ||
                    normalized.contains("hindi me baat") || normalized.contains("hindi mein baat") ||
                    normalized.contains("speak hindi") || normalized.contains("reply in hindi") ||
                    normalized.contains("हिंदी में बोलो") || normalized.contains("हिन्दी में बोलो") ||
                    normalized.contains("हिंदी में बात") || normalized.contains("हिन्दी में बात")) {
                    replyLanguage = "HINDI"
                } else if (normalized.contains("english me bolo") || normalized.contains("english mein bolo") ||
                    normalized.contains("speak english") || normalized.contains("reply in english") ||
                    normalized.contains("अंग्रेज़ी में बोलो") || normalized.contains("अंग्रेजी में बोलो")) {
                    replyLanguage = "ENGLISH"
                } else if (replyLanguage == "AUTO" &&
                    (prompt.any { it in '\\u0900'..'\\u097F' } ||
                     listOf("kya", "kaise", "kyun", "hai", "hain", "bolo", "batao", "mera", "tumhara")
                         .any { normalized.split(Regex("\\s+")).contains(it) })) {
                    replyLanguage = "HINDI"
                }

                val response = when (replyLanguage) {
                    "HINDI" -> activeConversation.sendMessage(
                        "केवल सरल और स्वाभाविक हिंदी में, देवनागरी लिपि में उत्तर दो। " +
                        "अंग्रेज़ी वाक्य या रोमन हिंदी का उपयोग मत करो। " +
                        "यदि सवाल अंग्रेज़ी में हो, तब भी जवाब हिंदी में ही देना। " +
                        "सवाल: " + prompt
                    )
                    "ENGLISH" -> activeConversation.sendMessage(
                        "Reply only in clear, simple English. Question: " + prompt
                    )
                    else -> activeConversation.sendMessage(
                        "Match the user's language. If the message is Hindi or Hinglish, answer in Hindi using Devanagari script. " +
                        "Question: " + prompt
                    )
                }
                var answer = response.toString().trim()
                if (answer.isEmpty()) {
                    error("Gemma ne khaali jawab diya. Ek baar phir poochho.")
                }

                // A small model may ignore the first language instruction. Retry once,
                // then never show an English-only answer while Hindi mode is selected.
                if (replyLanguage == "HINDI" && !containsEnoughHindi(answer)) {
                    val retry = activeConversation.sendMessage(
                        "पिछला उत्तर हिंदी में नहीं था। इसे ठीक करो। " +
                        "अब उपयोगकर्ता के सवाल का जवाब केवल देवनागरी हिंदी में दो। " +
                        "एक भी अंग्रेज़ी वाक्य मत लिखो। सवाल: " + prompt
                    ).toString().trim()
                    if (containsEnoughHindi(retry)) {
                        answer = retry
                    } else {
                        answer = "माफ़ कीजिए, यह छोटा ऑफलाइन मॉडल अभी इस सवाल का सही हिंदी जवाब नहीं बना पाया। कृपया सवाल सरल शब्दों में दोबारा पूछें।"
                    }
                }
                main.post { callback.onReply(answer) }
            } catch (error: Exception) {
                main.post {
                    callback.onError(error.message ?: "Offline reply failed.")
                }
            }
        }
    }

    private fun containsEnoughHindi(text: String): Boolean {
        val hindiLetters = text.count { it in '\\u0900'..'\\u097F' }
        val latinLetters = text.count { it in 'A'..'Z' || it in 'a'..'z' }
        return hindiLetters >= 2 && hindiLetters >= latinLetters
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
