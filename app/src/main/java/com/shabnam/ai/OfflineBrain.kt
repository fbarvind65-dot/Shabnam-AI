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
            Fact("पानी का रासायनिक सूत्र H₂O है। इसके एक अणु में दो हाइड्रोजन परमाणु और एक ऑक्सीजन परमाणु होता है。",
                listOf("pani ka rasayanik sutra", "pani ka formula", "water formula", "chemical formula of water", "पानी का रासायनिक सूत्र", "पानी का सूत्र", "जल का रासायनिक सूत्र")),
            Fact("चंद्रमा पृथ्वी का प्राकृतिक उपग्रह है। यह सूरज की रोशनी को परावर्तित करता है, इसलिए हमें चमकता दिखाई देता है。",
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
                listOf("week days", "days in a week", "सप्ताह में कितने दिन", "hafte me kitne din")),

            Fact("भारत की मुद्रा भारतीय रुपया है। इसका प्रतीक ₹ है。",
                listOf("bharat ki mudra", "india currency", "currency of india", "भारत की मुद्रा", "भारत का पैसा")),
            Fact("भारत का राष्ट्रीय पशु बाघ है。",
                listOf("national animal of india", "भारत का राष्ट्रीय पशु", "भारत का राष्ट्रीय जानवर")),
            Fact("भारत का राष्ट्रीय पक्षी मोर है。",
                listOf("national bird of india", "भारत का राष्ट्रीय पक्षी")),
            Fact("भारत 15 अगस्त 1947 को स्वतंत्र हुआ था。",
                listOf("bharat kab azad hua", "india independence date", "when did india become independent", "भारत कब आजाद हुआ", "भारत कब स्वतंत्र हुआ")),
            Fact("सौरमंडल में आठ ग्रह हैं: बुध, शुक्र, पृथ्वी, मंगल, बृहस्पति, शनि, अरुण और वरुण。",
                listOf("how many planets", "number of planets", "सौरमंडल में कितने ग्रह", "कितने ग्रह हैं")),
            Fact("मंगल ग्रह को लाल ग्रह कहा जाता है। इसकी सतह पर लौह ऑक्साइड के कारण लालिमा दिखाई देती है。",
                listOf("red planet", "which planet is red", "लाल ग्रह", "मंगल को लाल ग्रह क्यों")),
            Fact("बृहस्पति हमारे सौरमंडल का सबसे बड़ा ग्रह है。",
                listOf("largest planet", "biggest planet", "सबसे बड़ा ग्रह", "बृहस्पति कितना बड़ा")),
            Fact("सामान्य वायुदाब पर शुद्ध पानी लगभग 100 डिग्री सेल्सियस पर उबलता है。",
                listOf("boiling point of water", "water boils", "पानी कितने डिग्री पर उबलता", "पानी का क्वथनांक")),
            Fact("सामान्य वायुदाब पर पानी 0 डिग्री सेल्सियस पर जमता है。",
                listOf("freezing point of water", "water freezes", "पानी कितने डिग्री पर जमता", "पानी का हिमांक")),
            Fact("पृथ्वी के वायुमंडल में सबसे अधिक नाइट्रोजन गैस होती है। ऑक्सीजन दूसरी सबसे अधिक मात्रा वाली गैस है。",
                listOf("main gas in air", "air composition", "हवा में सबसे अधिक गैस", "वायु में कौन सी गैस")),
            Fact("पौधों की जड़ें मिट्टी से पानी और खनिज पदार्थ अवशोषित करती हैं。",
                listOf("plant roots", "roots function", "पौधों की जड़ का काम", "जड़ें क्या करती हैं")),
            Fact("मानव हृदय रक्त को पूरे शरीर में पंप करता है。",
                listOf("heart function", "what does the heart do", "हृदय का काम", "दिल क्या करता है")),
            Fact("मस्तिष्क सोचने, सीखने, याद रखने और शरीर की गतिविधियों को नियंत्रित करने में मदद करता है。",
                listOf("brain function", "what does the brain do", "मस्तिष्क का काम", "दिमाग क्या करता है")),
            Fact("CPU कंप्यूटर के निर्देशों को प्रोसेस करता है。",
                listOf("what does cpu do", "cpu function", "सीपीयू का काम", "cpu क्या करता है")),
            Fact("RAM कंप्यूटर की अस्थायी कार्यशील मेमोरी होती है。",
                listOf("what is ram", "ram meaning", "रैम क्या है", "ram का काम")),
            Fact("इंटरनेट दुनिया भर के कंप्यूटर नेटवर्क को जोड़ने वाला नेटवर्कों का नेटवर्क है。",
                listOf("what is internet", "internet kya hai", "इंटरनेट क्या है")),
            Fact("वेब ब्राउज़र वेबसाइट और वेब पेज खोलने के लिए उपयोग किया जाने वाला सॉफ्टवेयर है。",
                listOf("what is a web browser", "browser kya hai", "वेब ब्राउज़र क्या है", "ब्राउज़र किस काम आता है")),
            Fact("प्रोग्रामिंग में कंप्यूटर को काम कराने के लिए निर्देश लिखे जाते हैं。",
                listOf("what is programming", "programming kya hai", "प्रोग्रामिंग क्या है")),
            Fact("जावास्क्रिप्ट वेब विकास में व्यापक रूप से उपयोग होने वाली प्रोग्रामिंग भाषा है。",
                listOf("what is javascript", "javascript kya hai", "जावास्क्रिप्ट क्या है")),
            Fact("कोटलिन एक प्रोग्रामिंग भाषा है जिसका उपयोग Android ऐप बनाने में किया जाता है。",
                listOf("what is kotlin", "kotlin kya hai", "कोटलिन क्या है")),
            Fact("मशीन लर्निंग में कंप्यूटर उदाहरणों और डेटा से पैटर्न सीखता है。",
                listOf("what is machine learning", "machine learning kya hai", "मशीन लर्निंग क्या है")),
            Fact("न्यूरल नेटवर्क गणितीय इकाइयों की परतों से बने मॉडल होते हैं。",
                listOf("what is a neural network", "neural network kya hai", "न्यूरल नेटवर्क क्या है")),
            Fact("दो-चरणीय सत्यापन खाते में पासवर्ड के अलावा एक अतिरिक्त जाँच जोड़कर सुरक्षा बढ़ाता है。",
                listOf("two factor authentication", "two step verification", "दो चरण सत्यापन", "टू फैक्टर ऑथेंटिकेशन")),
            Fact("महत्वपूर्ण फाइलों का बैकअप रखने से मूल फाइल खोने या खराब होने पर उनकी प्रति उपलब्ध रहती है。",
                listOf("why backups", "backup importance", "बैकअप क्यों जरूरी", "बैकअप का फायदा")),
            Fact("सौर पैनल सूर्य के प्रकाश को विद्युत ऊर्जा में बदलते हैं。",
                listOf("what do solar panels do", "solar panel", "सौर पैनल क्या करते हैं", "सोलर पैनल"))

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

    fun close() {
        isReady = false
        worker.shutdown()
    }
}
