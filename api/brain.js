const SHABNAM_IDENTITY = "Main Shabnam hoon, tumhari personal AI assistant.";

const KNOWLEDGE = [
  { keys: ["bharat ki rajdhani", "india ki rajdhani", "bharat ka capital", "india ka capital", "भारत की राजधानी", "india capital", "capital of india"], reply: "भारत की राजधानी नई दिल्ली है। यह देश की केंद्र सरकार और संसद का मुख्यालय भी है।" },
  { keys: ["suraj kya hai", "sun kya hai", "what is the sun", "सूरज", "सूर्य", "सूरज क्या है", "सूरज क्या होता है", "सूर्य क्या है", "सूरज के बारे में", "सूर्य के बारे में"], reply: "सूरज हमारे सौरमंडल का तारा है। यह मुख्य रूप से हाइड्रोजन और हीलियम से बना है और अपने भीतर होने वाले नाभिकीय संलयन से प्रकाश और ऊष्मा देता है। पृथ्वी पर जीवन के लिए इसकी ऊर्जा बहुत महत्वपूर्ण है।" },
  { keys: ["chand kya hai", "moon kya hai", "what is the moon", "चाँद क्या है", "चंद्रमा क्या है"], reply: "चंद्रमा पृथ्वी का प्राकृतिक उपग्रह है। यह खुद रोशनी नहीं बनाता; सूरज की रोशनी इसकी सतह से परावर्तित होकर हमें दिखाई देती है। इसकी कलाएँ पृथ्वी, चंद्रमा और सूरज की बदलती स्थिति के कारण दिखती हैं।" },
  { keys: ["pani ka chakra", "water cycle", "वर्षा कैसे होती", "barish kaise hoti", "how rain forms"], reply: "सूरज की गर्मी से समुद्र, नदियों और मिट्टी का पानी भाप बनकर ऊपर उठता है। ठंडी हवा में यह भाप छोटी बूंदों वाले बादल बनाती है। बूंदें बड़ी और भारी होने पर बारिश के रूप में गिरती हैं। इस प्रक्रिया को जल चक्र कहते हैं।" },
  { keys: ["prithvi kya hai", "earth kya hai", "what is earth"], reply: "पृथ्वी सूरज से तीसरा ग्रह है। इसकी सतह पर तरल पानी, उपयुक्त तापमान और जीवन के लिए जरूरी वातावरण मौजूद है। पृथ्वी अपनी धुरी पर घूमती है, जिससे दिन और रात होते हैं; सूरज की परिक्रमा से साल बनता है।" },
  { keys: ["computer kya hai", "what is a computer"], reply: "कंप्यूटर एक इलेक्ट्रॉनिक मशीन है जो निर्देशों के अनुसार डेटा लेती है, उसे प्रोसेस करती है और परिणाम देती है। इसके मुख्य हिस्सों में प्रोसेसर, मेमोरी, स्टोरेज और इनपुट-आउटपुट उपकरण शामिल हैं।" },
  { keys: ["ai kya hai", "artificial intelligence", "आर्टिफिशियल इंटेलिजेंस", "आर्टिफिशियल इंटेलिजेंस समझाओ", "कृत्रिम बुद्धिमत्ता", "एआई क्या है", "एआई समझाओ"], reply: "आर्टिफिशियल इंटेलिजेंस यानी कृत्रिम बुद्धिमत्ता (AI), कंप्यूटर को ऐसे काम करने की क्षमता देने की तकनीक है जिनमें आम तौर पर इंसानी समझ की जरूरत पड़ती है। उदाहरण के लिए, AI भाषा में सवालों के जवाब दे सकता है, तस्वीरों में चीजें पहचान सकता है, आवाज को टेक्स्ट में बदल सकता है और जानकारी के आधार पर सुझाव दे सकता है। AI उदाहरणों और डेटा से पैटर्न सीखने वाले तरीकों का इस्तेमाल करता है। लेकिन हर AI सब कुछ नहीं जानता—उसकी जानकारी, ट्रेनिंग और बनाए गए नियमों की सीमाएँ होती हैं, इसलिए कभी-कभी वह गलत जवाब भी दे सकता है।" },
  { keys: ["photosynthesis", "paudhe khana kaise banate", "प्रकाश संश्लेषण"], reply: "पौधे प्रकाश संश्लेषण में सूरज की रोशनी, पानी और हवा की कार्बन डाइऑक्साइड का उपयोग करके अपना भोजन बनाते हैं। इस प्रक्रिया में ऑक्सीजन भी निकलती है।" },
  { keys: ["pani kitne degree par ubalta", "boiling point of water", "पानी कितने डिग्री पर उबलता", "पानी का क्वथनांक"], reply: "सामान्य वायुदाब पर शुद्ध पानी लगभग 100°C पर उबलता है। ऊँचाई और वायुदाब बदलने पर इसका क्वथनांक भी बदल सकता है।" },
  { keys: ["dil ka kaam", "heart function", "what does the heart do", "दिल का काम", "हृदय का काम"], reply: "हृदय एक मांसपेशीय अंग है जो पूरे शरीर में रक्त पंप करता है। रक्त ऑक्सीजन और पोषक तत्व पहुँचाता है तथा अपशिष्ट पदार्थों को हटाने में मदद करता है।" },
  { keys: ["oxygen kya hai", "what is oxygen", "ऑक्सीजन क्या है"], reply: "ऑक्सीजन एक रासायनिक तत्व और गैस है। मनुष्यों सहित कई जीव ऊर्जा प्राप्त करने की प्रक्रिया में ऑक्सीजन का उपयोग करते हैं। हवा में लगभग 21 प्रतिशत ऑक्सीजन होती है।" },
  { keys: ["solar system kya hai", "सौरमंडल क्या है", "what is solar system"], reply: "सौरमंडल में सूरज, उसके चारों ओर घूमने वाले आठ ग्रह, उनके उपग्रह, बौने ग्रह, क्षुद्रग्रह और धूमकेतु शामिल हैं। सूरज का गुरुत्वाकर्षण इन्हें बाँधे रखता है।" },
  { keys: ["internet kya hai", "what is the internet", "इंटरनेट क्या है"], reply: "इंटरनेट दुनिया भर के कंप्यूटर और उपकरणों को जोड़ने वाला नेटवर्कों का नेटवर्क है। इसके जरिए लोग जानकारी साझा करते हैं और वेबसाइट, संदेश तथा ऑनलाइन सेवाएँ इस्तेमाल करते हैं।" },
  { keys: ["taj mahal kahan hai", "where is taj mahal", "ताजमहल कहाँ है"], reply: "ताजमहल भारत के उत्तर प्रदेश राज्य के आगरा शहर में यमुना नदी के किनारे स्थित है। इसे मुगल सम्राट शाहजहाँ ने मुमताज़ महल की याद में बनवाया था।" },
  { keys: ["bharat kab azad hua", "when did india become independent", "भारत कब आजाद हुआ", "भारत कब स्वतंत्र हुआ"], reply: "भारत 15 अगस्त 1947 को ब्रिटिश शासन से स्वतंत्र हुआ। हर साल 15 अगस्त को स्वतंत्रता दिवस मनाया जाता है।" },
  { keys: ["democracy kya hai", "लोकतंत्र क्या है", "what is democracy"], reply: "लोकतंत्र ऐसी शासन व्यवस्था है जिसमें जनता अपने प्रतिनिधियों को चुनती है और सरकार जनता के प्रति जवाबदेह होती है।" },
  { keys: ["light ki speed", "speed of light", "प्रकाश की गति"], reply: "निर्वात में प्रकाश की गति लगभग 299,792 किलोमीटर प्रति सेकंड होती है। इसे अक्सर लगभग 3 लाख किलोमीटर प्रति सेकंड कहा जाता है।" },
  { keys: ["plants oxygen kaise banate", "how plants make oxygen", "पौधे ऑक्सीजन कैसे बनाते"], reply: "प्रकाश संश्लेषण के दौरान पौधे पानी और कार्बन डाइऑक्साइड का उपयोग करते हैं। इस प्रक्रिया में ऑक्सीजन उप-उत्पाद के रूप में बाहर निकलती है।" }
,
  { keys: ["gravity kya hai","guruttvakarshan kya hai","गुरुत्वाकर्षण क्या है","what is gravity"], reply: "गुरुत्वाकर्षण वह आकर्षण बल है जो द्रव्यमान वाली वस्तुओं के बीच काम करता है। पृथ्वी का गुरुत्वाकर्षण हमें सतह पर रखता है और वस्तुओं को नीचे गिराता है।" },
  { keys: ["atom kya hai","परमाणु क्या है","what is an atom"], reply: "परमाणु पदार्थ की मूल रासायनिक इकाई है। इसके केंद्र में प्रोटॉन और न्यूट्रॉन वाला नाभिक होता है और उसके आसपास इलेक्ट्रॉन पाए जाते हैं।" },
  { keys: ["pani ka rasayanik sutra", "pani ka formula", "water formula", "chemical formula of water", "पानी का रासायनिक सूत्र", "पानी का सूत्र", "जल का रासायनिक सूत्र"], reply: "पानी का रासायनिक सूत्र H₂O है। इसके एक अणु में दो हाइड्रोजन परमाणु और एक ऑक्सीजन परमाणु होता है।" },
  { keys: ["molecule kya hai","अणु क्या है","what is a molecule"], reply: "अणु दो या अधिक परमाणुओं के रासायनिक बंध से बना कण है। पानी का एक अणु दो हाइड्रोजन और एक ऑक्सीजन परमाणु से बनता है; इसका सूत्र H₂O है।" },
  { keys: ["force kya hai","बल क्या है","what is force"], reply: "बल धक्का या खिंचाव है जो किसी वस्तु की गति, दिशा या आकार बदल सकता है। बल की SI इकाई न्यूटन है।" },
  { keys: ["energy kya hai","ऊर्जा क्या है","what is energy"], reply: "ऊर्जा काम करने की क्षमता है। इसके कई रूप हैं, जैसे गतिज, स्थितिज, ऊष्मीय, रासायनिक, विद्युत और प्रकाश ऊर्जा। ऊर्जा एक रूप से दूसरे रूप में बदल सकती है।" },
  { keys: ["electricity kya hai","बिजली क्या है","what is electricity"], reply: "बिजली विद्युत आवेश और उसके प्रवाह से जुड़ी घटनाओं का नाम है। तार में आवेश का व्यवस्थित प्रवाह विद्युत धारा कहलाता है।" },
  { keys: ["sound kaise chalti","ध्वनि कैसे चलती","how does sound travel"], reply: "ध्वनि कंपन से पैदा होती है और हवा, पानी या ठोस पदार्थ जैसे माध्यम में तरंगों के रूप में चलती है। ध्वनि निर्वात में नहीं चल सकती।" },
  { keys: ["rainbow kaise banta","इंद्रधनुष कैसे बनता","how is a rainbow formed"], reply: "इंद्रधनुष तब बनता है जब सूरज की रोशनी पानी की बूंदों में मुड़ती, अलग-अलग रंगों में बँटती और अंदर परावर्तित होकर बाहर आती है।" },
  { keys: ["blood ka kaam","रक्त का काम","what does blood do"], reply: "रक्त शरीर में ऑक्सीजन, पोषक तत्व और हार्मोन पहुँचाता है तथा अपशिष्ट पदार्थ हटाने में मदद करता है। इसमें लाल और सफेद रक्त कोशिकाएँ, प्लेटलेट्स और प्लाज़्मा होते हैं।" },
  { keys: ["brain ka kaam","दिमाग का काम","what does the brain do"], reply: "मस्तिष्क शरीर का नियंत्रण और सूचना-प्रसंस्करण केंद्र है। यह सोचने, सीखने, याद रखने, इंद्रियों की जानकारी और शरीर की गतिविधियों में मदद करता है।" },
  { keys: ["dna kya hai","डीएनए क्या है","what is dna"], reply: "DNA यानी डीऑक्सीराइबोन्यूक्लिक एसिड वह अणु है जिसमें जीवों के विकास और कामकाज से जुड़ी आनुवंशिक जानकारी होती है।" },
  { keys: ["cell kya hai","कोशिका क्या है","what is a cell"], reply: "कोशिका जीवों की संरचना और कामकाज की मूल इकाई है। कुछ जीव एक कोशिका से बने होते हैं, जबकि मनुष्य जैसे जीवों में अनेक कोशिकाएँ होती हैं।" },
  { keys: ["bacteria kya hai","बैक्टीरिया क्या है","what are bacteria"], reply: "बैक्टीरिया सूक्ष्म एक-कोशिकीय जीव हैं। कई उपयोगी होते हैं; कुछ बीमारी भी पैदा कर सकते हैं।" },
  { keys: ["virus kya hai","वायरस क्या है","what is a virus"], reply: "वायरस बहुत छोटे संक्रामक कण होते हैं। वे अपनी प्रतिकृति बनाने के लिए जीवित कोशिका का उपयोग करते हैं। एंटीबायोटिक दवाएँ वायरस पर काम नहीं करतीं।" },
  { keys: ["human body mein kitni haddiyan","इंसान में कितनी हड्डियाँ","how many bones in adult human"], reply: "एक सामान्य वयस्क मानव कंकाल में 206 हड्डियाँ होती हैं। जन्म के समय हड्डियों की संख्या अधिक होती है और बढ़ने के दौरान कुछ हड्डियाँ जुड़ जाती हैं।" },
  { keys: ["largest planet","सबसे बड़ा ग्रह","सौरमंडल का सबसे बड़ा ग्रह"], reply: "बृहस्पति (Jupiter) सौरमंडल का सबसे बड़ा ग्रह है। यह मुख्य रूप से हाइड्रोजन और हीलियम से बना गैसीय विशाल ग्रह है।" },
  { keys: ["nearest star","पृथ्वी के सबसे पास तारा","closest star to earth"], reply: "सूरज पृथ्वी के सबसे पास का तारा है। सूरज के बाद निकटतम तारा प्रॉक्सिमा सेंटॉरी है।" },
  { keys: ["how many planets","कितने ग्रह हैं","सौरमंडल में कितने ग्रह"], reply: "हमारे सौरमंडल में आठ मान्य ग्रह हैं: बुध, शुक्र, पृथ्वी, मंगल, बृहस्पति, शनि, अरुण और वरुण।" },
  { keys: ["largest ocean","सबसे बड़ा महासागर","विश्व का सबसे बड़ा महासागर"], reply: "प्रशांत महासागर दुनिया का सबसे बड़ा और सबसे गहरा महासागर है।" },
  { keys: ["highest mountain","सबसे ऊँचा पर्वत","दुनिया का सबसे ऊँचा पर्वत"], reply: "समुद्र तल से ऊँचाई के आधार पर माउंट एवरेस्ट दुनिया का सबसे ऊँचा पर्वत शिखर है।" },
  { keys: ["bharat ke kitne rajya","भारत में कितने राज्य","how many states in india"], reply: "भारत में 28 राज्य और 8 केंद्र शासित प्रदेश हैं।" },
  { keys: ["bharat ka rashtriya pashu","भारत का राष्ट्रीय पशु","national animal of india"], reply: "भारत का राष्ट्रीय पशु बाघ है।" },
  { keys: ["bharat ka rashtriya pakshi","भारत का राष्ट्रीय पक्षी","national bird of india"], reply: "भारत का राष्ट्रीय पक्षी भारतीय मोर है।" },
  { keys: ["bharat ka samvidhan kab lagu","संविधान कब लागू हुआ","when did indian constitution come into effect"], reply: "भारत का संविधान 26 जनवरी 1950 को लागू हुआ। इसी दिन हर साल गणतंत्र दिवस मनाया जाता है।" },
  { keys: ["mahatma gandhi kaun the","महात्मा गांधी कौन थे","who was mahatma gandhi"], reply: "महात्मा गांधी भारत के स्वतंत्रता आंदोलन के प्रमुख नेता थे। उन्होंने अहिंसा और सत्याग्रह को संघर्ष के महत्वपूर्ण तरीके के रूप में अपनाया।" },
  { keys: ["computer ka cpu","सीपीयू क्या है","what is cpu"], reply: "CPU यानी Central Processing Unit कंप्यूटर के निर्देशों को पढ़कर उन पर काम करता है। इसे कंप्यूटर का मुख्य प्रोसेसर कहा जाता है।" },
  { keys: ["ram kya hai","रैम क्या है","what is ram"], reply: "RAM कंप्यूटर या फोन की अस्थायी कार्यशील मेमोरी है। चालू ऐप और डेटा इसमें रखे जाते हैं ताकि प्रोसेसर उन्हें जल्दी इस्तेमाल कर सके। बिजली बंद होने पर इसका डेटा सामान्यतः मिट जाता है।" },
  { keys: ["operating system kya hai","ऑपरेटिंग सिस्टम क्या है","what is an operating system"], reply: "ऑपरेटिंग सिस्टम वह मुख्य सॉफ्टवेयर है जो डिवाइस के हार्डवेयर और ऐप्स के बीच काम संभालता है। Android, Windows, Linux और iOS इसके उदाहरण हैं।" },
  { keys: ["algorithm kya hai","एल्गोरिदम क्या है","what is an algorithm"], reply: "एल्गोरिदम किसी समस्या को हल करने या काम पूरा करने के लिए दिए गए स्पष्ट, क्रमबद्ध चरणों का तरीका है।" },
  { keys: ["programming kya hai","प्रोग्रामिंग क्या है","what is programming"], reply: "प्रोग्रामिंग कंप्यूटर को निर्देश लिखकर देना है ताकि वह कोई काम कर सके। JavaScript, Python, Java और Kotlin इसके उदाहरण हैं।" },
  { keys: ["internet aur web mein antar","इंटरनेट और वेब में अंतर","difference between internet and web"], reply: "इंटरनेट दुनिया भर के नेटवर्कों का आधारभूत ढाँचा है। वर्ल्ड वाइड वेब इंटरनेट पर चलने वाली एक सेवा है, जिसमें वेबसाइट और वेब पेज ब्राउज़र से खोले जाते हैं।" },
  { keys: ["password secure kaise","पासवर्ड सुरक्षित कैसे","how to make a secure password"], reply: "मजबूत पासवर्ड लंबा और हर खाते के लिए अलग होना चाहिए। पासवर्ड मैनेजर और उपलब्ध होने पर दो-स्तरीय सत्यापन का उपयोग करो। अपना पासवर्ड किसी के साथ साझा मत करो।" },
  { keys: ["climate change kya hai","जलवायु परिवर्तन क्या है","what is climate change"], reply: "जलवायु परिवर्तन लंबे समय में पृथ्वी के तापमान और मौसम के पैटर्न में बदलाव है। आज का तेज बदलाव मुख्य रूप से ग्रीनहाउस गैसों के कारण हो रहा है।" },
  { keys: ["pollution kya hai","प्रदूषण क्या है","what is pollution"], reply: "प्रदूषण हवा, पानी या मिट्टी में हानिकारक पदार्थों या ऊर्जा के पहुँचने से होता है। इससे मनुष्य, जीव-जंतु, पौधे और पर्यावरण प्रभावित हो सकते हैं।" },
  { keys: ["fraction kya hai","भिन्न क्या है","what is a fraction"], reply: "भिन्न किसी पूरे हिस्से को दर्शाती है। इसमें ऊपर की संख्या अंश और नीचे की संख्या हर कहलाती है। 1/2 का अर्थ दो बराबर हिस्सों में से एक हिस्सा है।" },
  { keys: ["percentage kya hai","प्रतिशत क्या है","what is percentage"], reply: "प्रतिशत का अर्थ प्रति सौ है। 25 प्रतिशत यानी 100 में 25, जिसे 25/100 या 0.25 भी लिख सकते हैं।" },
  { keys: ["pi ki value","पाई का मान","value of pi"], reply: "गणितीय स्थिरांक π (पाई) का मान लगभग 3.14159 है। यह किसी वृत्त की परिधि और व्यास का अनुपात है।" }
];

const STOP_WORDS = new Set([
  "kya", "hai", "hain", "ka", "ki", "ke", "ko", "me", "mein", "aur", " batao",
  "mujhe", "please", "plz", "the", "is", "a", "an", "of", "what", "how", "tell",
  "about", "explain", "करो", "बताओ", "क्या", "है", "हैं", "का", "की", "के", "में",
  "मुझे", "और", "एक", "के", "लिए", "कैसे"
]);

const WORD_ALIASES = new Map(Object.entries({
  "btao": "batao", "btana": "batana", "bta": "batao", "plz": "please",
  "kyaa": "kya", "h": "hai", "he": "hai",
  "hain": "hai", "ho": "hai", "hu": "hoon", "hun": "hoon", "mai": "main",
  "me": "mein", "m": "main", "mujhe": "mujhe", "samjhao": "samjhana",
  "samjha": "samjhana", "smjhao": "samjhana", "smjha": "samjhana",
  "btao": "batao", "kese": "kaise", "kaise": "kaise", "kyu": "kyon",
  "q": "kyon", "kyo": "kyon", "kon": "kaun", "koun": "kaun",
  "rajdhani": "rajdhani", "capital": "capital", "explain": "samjhana",
  "describe": "samjhana", "meaning": "matlab", "matlab": "matlab"
}));

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("hi-IN")
    .replace(/[़॒॑]/g, "")
    .replace(/[!?.,;:()[\]{}"'’“”]+/g, " ")
    .replace(/([a-z])\1{2,}/g, "$1$1")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => WORD_ALIASES.get(word) || word)
    .join(" ");
}

function tokenize(value) {
  return normalize(value).split(" ").filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function editDistanceAtMostOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

function languageQueryTerms(value) {
  const ignored = new Set([
    "please", "tell", "me", "can", "you", "could", "would", "kindly",
    "explain", "describe", "about", "something", "little", "more",
    "mujhe", "zara", "kripya", "thoda", "thodi", "bhi", "to", "na",
    "batao", "batana", "samjhana", "karo", "kijiye", "hain", "hai"
  ]);
  return tokenize(value).filter((word) => !ignored.has(word));
}

function arithmeticReply(text) {
  const compact = String(text).replace(/,/g, "").trim();
  const hindiAdd = compact.match(/(-?\d+(?:\.\d+)?)\s*(?:में|me)\s*(-?\d+(?:\.\d+)?)\s*(?:जोड़ें|जोड़ो|जोड़|joden|jodo|jod|jama karein|add)/i);
  if (hindiAdd) return "जवाब: " + (Number(hindiAdd[1]) + Number(hindiAdd[2]));
  const match = compact.match(/(?:^|[^\d.])(-?\d+(?:\.\d+)?)\s*([+*/%-])\s*(-?\d+(?:\.\d+)?)(?:[^\d.]|$)/);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[3]);
  let result;
  switch (match[2]) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*": result = a * b; break;
    case "/":
      if (b === 0) return "शून्य से भाग नहीं कर सकते।";
      result = a / b;
      break;
    case "%":
      if (b === 0) return "शून्य से भाग नहीं कर सकते।";
      result = a % b;
      break;
    default: return null;
  }
  return Number.isFinite(result) ? "जवाब: " + result : "इस गणना का परिणाम नहीं निकाल पाई।";
}

function retrieveMemory(text, memories) {
  const q = normalize(text);
  if (!/(yaad|memory|remember|save kiya|bataya tha|maine kaha|याद|सेव किया)/.test(q)) return null;
  const terms = tokenize(q);
  const ranked = memories
    .filter((item) => item && typeof item.text === "string" && item.text.trim())
    .map((item) => {
      const body = normalize(item.text);
      const score = terms.reduce((total, term) => total + (body.includes(term) ? 1 : 0), 0);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);
  const selected = ranked.filter((entry) => entry.score > 0).slice(0, 3);
  if (!selected.length) return "तुम्हारी सेव की गई यादों में इस सवाल से जुड़ी जानकारी नहीं मिली।";
  return "तुम्हारी सेव की गई यादों से: " + selected.map(({ item }) => item.text).join(" | ");
}

function knowledgeReply(text) {
  const q = normalize(text);
  let best = null;
  for (const item of KNOWLEDGE) {
    for (const key of item.keys) {
      const k = normalize(key);
      if (q.includes(k) && (!best || k.length > best.length)) best = { item, length: k.length };
    }
  }
  if (best) return best.item.reply;

  // Match the topic even when the user changes sentence order or adds polite wording.
  const words = languageQueryTerms(q);
  const ranked = KNOWLEDGE.map((item) => {
    let bestScore = 0;
    for (const key of item.keys) {
      const terms = languageQueryTerms(key);
      if (!terms.length) continue;
      const matched = terms.filter((term) =>
        words.some((word) => word === term || editDistanceAtMostOne(word, term))
      ).length;
      const coverage = matched / terms.length;
      const queryCoverage = matched / Math.max(1, words.length);
      const score = coverage * 0.7 + queryCoverage * 0.3;
      if (score > bestScore) bestScore = score;
    }
    return { item, score: bestScore };
  }).sort((a, b) => b.score - a.score);

  if (ranked[0]?.score >= 0.68 &&
      (ranked.length === 1 || ranked[0].score - ranked[1].score >= 0.12)) {
    return ranked[0].item.reply;
  }
  return null;
}

function cybersecurityReply(text) {
  const q = normalize(text);
  if (/(python.*security|security.*python|साइबर.*कोड|हैकिंग.*कोड|coding.*hacking|हैकिंग की कोडिंग)/i.test(q)) return "मैं Python और JavaScript में सुरक्षा-जाँच के सुरक्षित प्रोग्राम समझाने और लिखने में मदद कर सकती हूँ—जैसे password-strength checker, log analyzer और अपने प्रोजेक्ट का input validator। पहले काम और उसका अधिकृत दायरा बताओ।";
  if (/(hacking|hacker|हैकिंग|हैकर|ethical hacking|साइबर सुरक्षा|cybersecurity)/i.test(q)) {
    if (/(illegal|bina permission|अनुमति के बिना|dusre ke server|किसी दूसरे के सिस्टम|घुसपैठ)/i.test(q)) {
      return "मैं अनधिकृत सिस्टम में घुसपैठ या नुकसान पहुँचाने के निर्देश नहीं दूँगी। लेकिन उसी तकनीक का सुरक्षित सिद्धांत, जोखिम और अपने लैब या अनुमति वाले सिस्टम की सुरक्षा जाँच समझा सकती हूँ।";
    }
    return "Hacking का अर्थ कंप्यूटर सिस्टम की कमजोरियों को समझना और उनका परीक्षण करना है। Ethical Hacking में पहले स्पष्ट अनुमति और तय दायरा जरूरी होता है। मैं नेटवर्किंग, Linux, Python, वेब सुरक्षा, कमजोरियों की पहचान और उन्हें ठीक करने की Coding सिखा सकती हूँ।";
  }
  if (/(phishing|फिशिंग)/i.test(q)) return "Phishing एक धोखाधड़ी की तकनीक है जिसमें नकली संदेश या वेबसाइट से पासवर्ड जैसी जानकारी लेने की कोशिश होती है। बचाव के लिए URL जाँचो, MFA चालू रखो और संदिग्ध लिंक न खोलो।";
  if (/(malware|वायरस हमला|मैलवेयर|ransomware)/i.test(q)) return "Malware ऐसा सॉफ्टवेयर है जो डिवाइस या डेटा को नुकसान पहुँचा सकता है या अनधिकृत काम कर सकता है। बचाव में अपडेट, भरोसेमंद ऐप स्रोत, बैकअप और सुरक्षा जाँच शामिल हैं।";
  if (/(firewall|फ़ायरवॉल)/i.test(q)) return "Firewall नेटवर्क ट्रैफिक पर नियम लागू करके अनचाहे कनेक्शन रोकने या सीमित करने में मदद करता है। इसे केवल जरूरी सेवाओं की अनुमति देने के लिए कॉन्फ़िगर किया जाता है।";
  if (/(encryption|एन्क्रिप्शन|कूटलेखन)/i.test(q)) return "Encryption डेटा को ऐसी रूपरेखा में बदलता है जिसे सही key के बिना पढ़ना कठिन हो। HTTPS और end-to-end encrypted messaging इसके आम उपयोग हैं।";
  if (/(sql injection|एसक्यूएल इंजेक्शन)/i.test(q)) return "SQL Injection तब हो सकता है जब ऐप यूज़र इनपुट को असुरक्षित तरीके से SQL query में जोड़ता है। बचाव के लिए parameterized queries या prepared statements इस्तेमाल करें और डेटाबेस खाते को न्यूनतम अधिकार दें।";
  if (/(xss|cross site scripting)/i.test(q)) return "Cross-Site Scripting (XSS) वेब ऐप की कमजोरी है जिसमें अविश्वसनीय इनपुट पेज पर सक्रिय सामग्री बन सकता है। बचाव के लिए output encoding, सुरक्षित templating और Content Security Policy अपनाएँ।";
  if (/(port kya hai|port scanning|port scanner|पोर्ट स्कैन)/i.test(q)) return "Network port किसी डिवाइस पर किसी सेवा का तार्किक दरवाज़ा होता है। Port inventory केवल अपने डिवाइस या स्पष्ट अनुमति वाले लैब पर करें; अनजान सार्वजनिक सिस्टम को स्कैन न करें।";
  if (/(vulnerability|कमजोरी|कमज़ोरी|सुरक्षा खामी)/i.test(q)) return "Vulnerability सॉफ्टवेयर या कॉन्फ़िगरेशन की ऐसी कमजोरी है जिसका गलत फायदा उठाया जा सकता है। सुरक्षित प्रक्रिया है: अनुमति और दायरा तय करना, अपडेट/कॉन्फ़िगरेशन जाँचना, जोखिम दर्ज करना और सुधार के बाद दोबारा जाँचना।";
  if (/(password checker|पासवर्ड चेकर|मजबूत पासवर्ड)/i.test(q)) return "Password checker पासवर्ड की लंबाई और आम कमजोर पैटर्न जाँच सकता है। पासवर्ड को किसी सर्वर पर भेजे बिना डिवाइस पर जाँचें; असली पासवर्ड चैट में कभी साझा न करें।";
  return null;
}

function answer(text, memories = [], conversation = []) {
  const q = normalize(text);
  if (!q) return "अपना सवाल लिखो, मैं समझने की कोशिश करूँगी।";

  // Answer each clearly separated question instead of silently handling only the last topic.
  const parts = String(text).split(/(?<=[?।!])\s+/u).map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    return parts.map((part) => answer(part, memories, conversation)).join("\n\n");
  }

  const cyber = cybersecurityReply(text);\n  if (cyber) return cyber;\n\n  const math = arithmeticReply(text);
  if (math) return math;

  if (/^(hi|hello|hey|namaste|namaskar|hii|helo|salam|नमस्ते|नमस्कार)$/.test(q)) {
    return "नमस्ते! मैं Shabnam हूँ। बताओ, आज किस काम में मदद चाहिए?";
  }

  if (/(tumhara naam|aapka naam|who are you|who r u|kaun ho|तुम कौन हो|तुम्हें किसने बनाया|तुम्हे किसने बनाया|तुम्हारा नाम|आपका नाम)/.test(q)) {
    return SHABNAM_IDENTITY + " मुझे Shabnam AI प्रोजेक्ट के कोड से बनाया गया है। मेरा जवाब देने वाला Core Shabnam के अपने कोड पर चलता है।";
  }

  if (/(gemini|cloudflare|google ai)/.test(q)) {
    return "नहीं। इस संस्करण में Shabnam अपने Core के कोड से जवाब देती है; कोई बाहरी AI सेवा जवाब बनाने के लिए कॉल नहीं होती।";
  }

  if (/(tum kya kar sakti|kya kar sakte|help|madad|क्या कर सकती|मदद करोगी)/.test(q)) {
    return "मैं बातचीत, सामान्य जानकारी, सरल गणना, तुम्हारी सेव की गई यादें और Shabnam ऐप से जुड़े सवालों में मदद कर सकती हूँ। मेरी जानकारी अभी सीमित है; जिस बात का भरोसेमंद जवाब नहीं होगा, वहाँ मैं साफ बताऊँगी।";
  }

  const remembered = retrieveMemory(text, memories);
  if (remembered) return remembered;

  if (/(shabnam|project|app|application|brain|dimag|शबनम)/.test(q)) {
    return "Shabnam का अपना Core अब अपने कोड में जवाब तैयार करता है। इसमें बातचीत के नियम, गणना, जानकारी खोजने और सेव की गई यादों से सही बात निकालने वाले हिस्से हैं। इसे आगे नए ज्ञान और भाषा-समझ के साथ बढ़ाया जा सकता है।";
  }

  if (/(dhanyavaad|shukriya|thanks|thank you|धन्यवाद|शुक्रिया)/.test(q)) {
    return "स्वागत है। और क्या जानना है?";
  }

  const known = knowledgeReply(text);
  if (known) return known;

  if (conversation.length > 1 && /^(aur|और|thoda aur|थोड़ा और|explain more|more detail|example|उदाहरण)/.test(q)) {
    const previousUser = [...conversation].slice(0, -1).reverse().find((item) => item && item.role === "user" && typeof item.content === "string");
    const previousFact = previousUser ? knowledgeReply(previousUser.content) : null;
    if (previousFact) return "पिछले सवाल के बारे में: " + previousFact + " अभी मेरे ज्ञान-भंडार में इस विषय की पक्की जानकारी इतनी ही है।";
    return "किस विषय के बारे में और जानना है? उसका नाम लिखो।";
  }

  return "यह सवाल मेरी अभी की जानकारी में नहीं है। मैं अंदाज़ा लगाकर गलत जवाब नहीं दूँगी। Shabnam के अपने ज्ञान-भंडार में इस विषय की जानकारी जोड़ने पर मैं इसका जवाब दे पाऊँगी।";
}

module.exports = { answer, arithmeticReply, retrieveMemory, knowledgeReply, normalize };
