export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', speech: 'en-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speech: 'hi-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speech: 'ta-IN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', speech: 'te-IN' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', speech: 'bn-IN' },
  { code: 'mr', label: 'Marathi', native: 'मराठी', speech: 'mr-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം', speech: 'ml-IN' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી', speech: 'gu-IN' },
];

export function getLanguageMeta(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export const NAV_LABELS = {
  en: { dashboard: 'Dashboard', chat: 'AI Chatbot', pdf: 'PDF Summarizer', quiz: 'Quiz Generator', flashcards: 'Flashcards', planner: 'Study Planner', history: 'Chat History' },
  hi: { dashboard: 'डैशबोर्ड', chat: 'AI चैटबॉट', pdf: 'PDF सारांश', quiz: 'क्विज़ जनरेटर', flashcards: 'फ्लैशकार्ड', planner: 'अध्ययन योजनाकार', history: 'चैट इतिहास' },
  ta: { dashboard: 'டாஷ்போர்டு', chat: 'AI அரட்டை', pdf: 'PDF சுருக்கம்', quiz: 'வினாடி வினா', flashcards: 'ஃபிளாஷ்கார்டுகள்', planner: 'படிப்பு திட்டம்', history: 'அரட்டை வரலாறு' },
  te: { dashboard: 'డాష్‌బోర్డ్', chat: 'AI చాట్‌బాట్', pdf: 'PDF సారాంశం', quiz: 'క్విజ్ జనరేటర్', flashcards: 'ఫ్లాష్ కార్డులు', planner: 'చదువు ప్రణాళిక', history: 'చాట్ చరిత్ర' },
  bn: { dashboard: 'ড্যাশবোর্ড', chat: 'AI চ্যাটবট', pdf: 'PDF সারাংশ', quiz: 'কুইজ জেনারেটর', flashcards: 'ফ্ল্যাশকার্ড', planner: 'পড়ার পরিকল্পনা', history: 'চ্যাট ইতিহাস' },
  mr: { dashboard: 'डॅशबोर्ड', chat: 'AI चॅटबॉट', pdf: 'PDF सारांश', quiz: 'क्विझ जनरेटर', flashcards: 'फ्लॅशकार्ड', planner: 'अभ्यास नियोजन', history: 'चॅट इतिहास' },
  kn: { dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', chat: 'AI ಚಾಟ್‌ಬಾಟ್', pdf: 'PDF ಸಾರಾಂಶ', quiz: 'ರಸಪ್ರಶ್ನೆ', flashcards: 'ಫ್ಲ್ಯಾಶ್‌ಕಾರ್ಡ್‌ಗಳು', planner: 'ಅಧ್ಯಯನ ಯೋಜನೆ', history: 'ಚಾಟ್ ಇತಿಹಾಸ' },
  ml: { dashboard: 'ഡാഷ്‌ബോർഡ്', chat: 'AI ചാറ്റ്ബോട്ട്', pdf: 'PDF സംഗ്രഹം', quiz: 'ക്വിസ് ജനറേറ്റർ', flashcards: 'ഫ്ലാഷ് കാർഡുകൾ', planner: 'പഠന പ്ലാനർ', history: 'ചാറ്റ് ചരിത്രം' },
  gu: { dashboard: 'ડેશબોર્ડ', chat: 'AI ચેટબોટ', pdf: 'PDF સારાંશ', quiz: 'ક્વિઝ જનરેટર', flashcards: 'ફ્લેશકાર્ડ્સ', planner: 'અભ્યાસ આયોજક', history: 'ચેટ ઇતિહાસ' },
};

export const HERO_SUBTITLES = {
  en: 'Your premium college copilot for learning faster, understanding deeper, and scoring higher.',
  hi: 'तेज़ सीखने और बेहतर समझने के लिए आपका स्मार्ट कॉलेज AI सहायक।',
  ta: 'வேகமாகக் கற்றுக்கொள்ள உங்கள் ஸ்மார்ட் கல்லூரி AI உதவியாளர்.',
  te: 'వేగంగా నేర్చుకోవడానికి మీ స్మార్ట్ కాలేజ్ AI సహాయకుడు.',
  bn: 'দ্রুত শেখার জন্য আপনার স্মার্ট কলেজ AI সহকারী।',
  mr: 'जलद शिकण्यासाठी तुमचा स्मार्ट कॉलेज AI सहाय्यक.',
  kn: 'ವೇಗವಾಗಿ ಕಲಿಯಲು ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಕಾಲೇಜು AI ಸಹಾಯಕ.',
  ml: 'വേഗത്തിൽ പഠിക്കാൻ നിങ്ങളുടെ സ്മാർട്ട് കോളേജ് AI സഹായി.',
  gu: 'ઝડપથી શીખવા માટે તમારો સ્માર્ટ કોલેજ AI સહાયક.',
};

export const CHAT_PLACEHOLDERS = {
  en: 'Ask anything — a college topic, general knowledge, coding, everyday how-to, or casual chat…',
  hi: 'AURORE से कुछ भी पूछें — कठिन अवधारणा, गणित या परीक्षा विषय…',
  ta: 'AURORE-இடம் எதையும் கேளுங்கள்…',
  te: 'AURORE ని ఏదైనా అడగండి…',
  bn: 'AURORE-কে যেকোনো প্রশ্ন করুন…',
  mr: 'AURORE ला काहीही विचारा…',
  kn: 'AURORE ಅನ್ನು ಏನಾದರೂ ಕೇಳಿ…',
  ml: 'AURORE-നോട് എന്തും ചോദിക്കൂ…',
  gu: 'AURORE ને કંઈપણ પૂછો…',
};
