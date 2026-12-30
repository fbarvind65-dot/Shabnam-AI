package com.shabnam.ai

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.text.Normalizer
import java.util.Locale
import java.util.concurrent.Executors

/**
 * Shabnam's independent on-device coded brain.
 * It does not download, load, or call a third-party language model.
 * The first release provides deterministic Hindi/Hinglish/English intents,
 * arithmetic, a small knowledge base, and short follow-up context.
 */
class OfflineBrain(context: Context) {
    interface Callback {
        fun onReady()
        fun onReply(text: String)
        fun onError(message: String)
    }

    private val worker = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())

    @Volatile var isReady: Boolean = true
        private set

    @Volatile private var lastTopic: String = ""
    @Volatile private var lastReply: String = ""

    fun hasModel(): Boolean = true

    fun load(callback: Callback) {
        isReady = true
        main.post { callback.onReady() }
    }

    fun send(message: String, callback: Callback) {
        val prompt = message.trim()
        if (prompt.isEmpty()) return
        worker.execute {
            try {
                val reply = answer(prompt)
                main.post { callback.onReply(reply) }
            } catch (error: Exception) {
                main.post { callback.onError(error.message ?: "Shabnam Core mein dikkat aayi.") }
            }
        }
    }

    private fun answer(raw: String): String {
        val q = normalize(raw)
        if (q.isBlank()) return "अपना सवाल लिखो, मैं समझने की कोशिश करूँगी।"
        codingOnlyReply(prompt)?.let { return it }


        arithmetic(q)?.let { return it }

        if (q in listOf("hi", "hello", "hey", "hii", "helo", "namaste", "namaskar", "नमस्ते", "नमस्कार")) {
            return "नमस्ते! मैं Shabnam हूँ। बताओ, आज किस काम में मदद चाहिए?"
        }
        if (matches(q, listOf("tumhara naam", "aapka naam", "who are you", "kaun ho", "तुम्हारा नाम", "आपका नाम"))) {
            return "मेरा नाम Shabnam है। मैं अपने स्थानीय Core से जवाब देती हूँ।"
        }
        if (matches(q, listOf("hindi me bolo", "hindi mein bolo", "speak hindi", "reply in hindi", "हिंदी में बोलो", "हिन्दी में बोलो"))) {
            return "ठीक है। अब मैं सरल हिंदी में जवाब दूँगी।"
        }
        if (matches(q, listOf("english me bolo", "english mein bolo", "speak english", "reply in english", "अंग्रेजी में बोलो", "अंग्रेज़ी में बोलो"))) {
            return "Okay. I will reply in simple English."
        }
        if (matches(q, listOf("tum kya kar sakti", "what can you do", "help", "मदद", "क्या कर सकती"))) {
            return "मैं अभिवादन, सरल गणना, कुछ सामान्य ज्ञान, Shabnam ऐप से जुड़े सवाल और बातचीत के छोटे follow-up संभाल सकती हूँ। मेरी जानकारी अभी सीमित है।"
        }
        if (matches(q, listOf("gemini", "cloudflare", "third party ai", "बाहरी ai"))) {
            return "नहीं। यह स्थानीय Shabnam Core है। जवाब बनाने के लिए Gemini या Cloudflare जैसी AI सेवा नहीं बुलाती।"
        }
        if (matches(q, listOf("dhanyavaad", "shukriya", "thanks", "thank you", "धन्यवाद", "शुक्रिया"))) {
            return "स्वागत है। और क्या जानना है?"
        }
        if (matches(q, listOf("kaise ho", "how are you", "कैसी हो", "कैसे हो"))) {
            return "मैं ठीक से काम कर रही हूँ और तुम्हारी मदद के लिए तैयार हूँ।"
        }

        val facts = listOf(
            Fact("भारत की राजधानी नई दिल्ली है। यह केंद्र सरकार और संसद का मुख्यालय भी है。",
                listOf("bharat ki rajdhani", "india capital", "capital of india", "भारत की राजधानी")),
            Fact("सूरज हमारे सौरमंडल का तारा है। यह हाइड्रोजन और हीलियम से बना है। इसके भीतर नाभिकीय संलयन से ऊर्जा निकलती है, जो पृथ्वी पर प्रकाश और गर्मी देती है。",
                listOf("suraj kya hai", "suraj kya hota hai", "suraj ke bare mein", "suraj ke baare mein", "sun kya hai", "what is the sun", "सूरज", "सूर्य", "सूरज क्या है", "सूरज क्या होता है", "सूर्य क्या है", "सूरज के बारे में", "सूर्य के बारे में")),
            Fact("पानी का रासायनिक सूत्र H₂O है। इसके एक अणु में दो हाइड्रोजन परमाणु और एक ऑक्सीजन परमाणु होता है。",\n                listOf("pani ka rasayanik sutra", "pani ka formula", "water formula", "chemical formula of water", "पानी का रासायनिक सूत्र", "पानी का सूत्र", "जल का रासायनिक सूत्र")),\n            Fact("चंद्रमा पृथ्वी का प्राकृतिक उपग्रह है। यह सूरज की रोशनी को परावर्तित करता है, इसलिए हमें चमकता दिखाई देता है。",
                listOf("chand kya hai", "moon kya hai", "what is the moon", "चाँद क्या है", "चंद्रमा क्या है")),
            Fact("सूरज की गर्मी से पानी भाप बनकर ऊपर उठता है। ठंडा होकर भाप बादल बनाती है और बूंदें भारी होने पर बारिश होती है। इसे जल चक्र कहते हैं。",
                listOf("water cycle", "barish kaise hoti", "how rain forms", "पानी का चक्र", "वर्षा कैसे होती")),
            Fact("पृथ्वी सूरज से तीसरा ग्रह है। अपनी धुरी पर घूमने से दिन और रात होते हैं और सूरज की परिक्रमा से एक साल बनता है。",
                listOf("prithvi kya hai", "earth kya hai", "what is earth", "पृथ्वी क्या है")),
            Fact("कंप्यूटर निर्देशों के अनुसार डेटा लेता है, उसे प्रोसेस करता है और परिणाम देता है। इसके मुख्य हिस्से प्रोसेसर, मेमोरी, स्टोरेज और इनपुट-आउटपुट उपकरण हैं。",
                listOf("computer kya hai", "what is a computer", "कंप्यूटर क्या है")),
            Fact("कृत्रिम बुद्धिमत्ता (AI) कंप्यूटर विज्ञान का क्षेत्र है। इसमें ऐसे सिस्टम बनाए जाते हैं जो भाषा, पैटर्न और जानकारी पर काम करके कुछ बुद्धिमान कार्य कर सकें。",
                listOf("ai kya hai", "artificial intelligence", "कृत्रिम बुद्धिमत्ता", "एआई क्या है")),
            Fact("प्रकाश संश्लेषण में पौधे सूरज की रोशनी, पानी और कार्बन डाइऑक्साइड से अपना भोजन बनाते हैं। इस प्रक्रिया में ऑक्सीजन भी निकलती है。",
                listOf("photosynthesis", "प्रकाश संश्लेषण", "paudhe khana kaise banate")),
            Fact("भारत का राष्ट्रीय ध्वज तिरंगा है। इसमें ऊपर केसरिया, बीच में सफेद और नीचे हरा रंग होता है। बीच में नीले रंग का अशोक चक्र है。",
                listOf("bharat ka jhanda", "india flag", "national flag of india", "भारत का झंडा")),
            Fact("एक सप्ताह में सात दिन होते हैं: सोमवार, मंगलवार, बुधवार, गुरुवार, शुक्रवार, शनिवार और रविवार。",
                listOf("week days", "days in a week", "सप्ताह में कितने दिन", "hafte me kitne din"))
        )

        val exact = facts.firstOrNull { fact -> fact.keys.any { key -> q.contains(normalize(key)) } }
        if (exact != null) {
            lastTopic = q
            lastReply = exact.reply
            return exact.reply
        }

        if (matches(q, listOf("aur batao", "thoda aur", "explain more", "more detail", "और बताओ", "थोड़ा और", "विस्तार से"))) {
            return if (lastReply.isNotBlank()) {
                "पिछले विषय के बारे में: $lastReply अभी मेरे स्थानीय ज्ञान में इतनी ही पक्की जानकारी है।"
            } else {
                "किस विषय के बारे में और जानना है? उसका नाम लिखो।"
            }
        }
        if (matches(q, listOf("shabnam app", "shabnam project", "shabnam ka dimag", "शबनम ऐप", "शबनम का दिमाग"))) {
            return "Shabnam का स्थानीय Core इस फोन पर नियमों, गणना और अपने छोटे ज्ञान-भंडार से जवाब देता है। इसे नए विषयों और बेहतर भाषा-समझ के साथ आगे बढ़ाया जा सकता है।"
        }

        return "यह सवाल अभी मेरी स्थानीय जानकारी में नहीं है। मैं अंदाज़ा लगाकर गलत जवाब नहीं दूँगी। इस विषय का भरोसेमंद ज्ञान Shabnam में जोड़ना होगा।"
    }

    private data class Fact(val reply: String, val keys: List<String>)

    private fun normalize(value: String): String =
        Normalizer.normalize(value, Normalizer.Form.NFKC)
            .lowercase(Locale.ROOT)
            .replace(Regex("[!?.,;:()\\[\\]{}\\\"'’“”]+"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()

    private fun matches(q: String, terms: List<String>): Boolean =
        terms.any { q.contains(normalize(it)) }

    private fun arithmetic(q: String): String? {
        val match = Regex("(?:^|[^0-9.])(-?\\d+(?:\\.\\d+)?)\\s*([+\\-*/%])\\s*(-?\\d+(?:\\.\\d+)?)(?:[^0-9.]|$)").find(q)
            ?: return null
        val a = match.groupValues[1].toDoubleOrNull() ?: return null
        val b = match.groupValues[3].toDoubleOrNull() ?: return null
        val result = when (match.groupValues[2]) {
            "+" -> a + b
            "-" -> a - b
            "*" -> a * b
            "/" -> if (b == 0.0) return "शून्य से भाग नहीं कर सकते।" else a / b
            "%" -> if (b == 0.0) return "शून्य से भाग नहीं कर सकते।" else a % b
            else -> return null
        }
        return if (result.isFinite()) "जवाब: ${if (result % 1.0 == 0.0) result.toLong() else result}" else null
    }


    private fun codingOnlyReply(prompt: String): String? {
        val q = prompt.lowercase(Locale.ROOT)
        if (q in listOf("hi", "hello", "hey", "namaste", "नमस्ते")) {
            return "नमस्ते! Shabnam Coding Specialist Mode में है। Programming, debugging, testing, Android और web के काम भेजो।"
        }
        if (Regex("ethical hacking|cybersecurity|साइबर सुरक्षा|हैकिंग").containsMatchIn(q)) {
            return "मैं केवल authorized defensive security, secure coding और code review में मदद कर सकती हूँ। बिना अनुमति access, malware या credential theft में मदद नहीं करूँगी।"
        }
        val coding = Regex("code|coding|program|debug|error|bug|test|\\bapp\\b|application|android|website|\\bapi\\b|database|github|build|deploy|कोड|प्रोग्राम|ऐप|वेबसाइट|एरर|डिबग|गिटहब").containsMatchIn(q)
        if (!coding) return "Shabnam अब Coding Specialist Mode में है। मैं programming, debugging, testing, Android, web, API और GitHub tasks पर focus करती हूँ। अपना coding task या code भेजो।"
        if (Regex("hello world|first program|पहला प्रोग्राम").containsMatchIn(q)) {
            return when {
                "kotlin" in q -> "Kotlin:\nfun main() {\n    println(\"Hello, world!\")\n}"
                "java" in q -> "Java:\npublic class Main { public static void main(String[] args) { System.out.println(\"Hello, world!\"); } }"
                "javascript" in q || Regex("\\bjs\\b").containsMatchIn(q) -> "JavaScript:\nconsole.log(\"Hello, world!\");"
                else -> "Python:\nprint(\"Hello, world!\")"
            }
        }
        if (Regex("debug|fix|error|bug|गलती|एरर|ठीक करो").containsMatchIn(q)) {
            return "Exact error/stack trace, related code aur expected vs actual output bhejo. Main root cause, patch aur regression test par kaam karungi; bina test kiye fix-pass claim nahi karungi."
        }
        if (Regex("test|testing|टेस्ट|जाँच").containsMatchIn(q)) {
            return "Main unit, boundary, invalid-input, error-path aur regression tests banaungi. Existing code aur test framework bhejo."
        }
        if (Regex("review|audit|check|optimize|refactor|जाँचो|समीक्षा").containsMatchIn(q)) {
            return "Main correctness, edge cases, readability, performance, security aur test coverage review karungi. File ya code bhejo."
        }
        return "Coding task samajh aaya. Exact requirement, language aur relevant files bhejo. Is local Android Core mein abhi full generative coding model nahi hai."
    }

    fun close() {
        isReady = false
        worker.shutdown()
    }
}
