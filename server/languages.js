export const LANGUAGE_MAP = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  gu: 'Gujarati (ગુજરાતી)',
};

const DEMO_NOTICES = {
  en: 'Demo Mode is active. Set GEMINI_API_KEY in your server .env file for full real-time AI answers.',
  hi: 'डेमो मोड सक्रिय है। हिन्दी में पूर्ण AI उत्तरों के लिए सर्वर की .env फ़ाइल में GEMINI_API_KEY सेट करें।',
  ta: 'டெமோ முறை செயலில் உள்ளது. முழுமையான தமிழ் AI பதில்களுக்கு சர்வரின் .env கோப்பில் GEMINI_API_KEY அமைக்கவும்.',
  te: 'డెమో మోడ్ యాక్టివ్‌గా ఉంది. పూర్తి తెలుగు AI సమాధానాల కోసం సర్వర్ .env ఫైల్‌లో GEMINI_API_KEY సెట్ చేయండి.',
  bn: 'ডেমো মোড সক্রিয় আছে। সম্পূর্ণ বাংলা AI উত্তরের জন্য সার্ভারের .env ফাইলে GEMINI_API_KEY সেট করুন।',
  mr: 'डेमो मोड सक्रिय आहे. संपूर्ण मराठी AI उत्तरांसाठी सर्व्हरच्या .env फाइलमध्ये GEMINI_API_KEY सेट करा.',
  kn: 'ಡೆಮೋ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ. ಪೂರ್ಣ ಕನ್ನಡ AI ಉತ್ತರಗಳಿಗಾಗಿ ಸರ್ವರ್ .env ಫೈಲ್‌ನಲ್ಲಿ GEMINI_API_KEY ಹೊಂದಿಸಿ.',
  ml: 'ഡെമോ മോഡ് സജീവമാണ്. പൂർണ്ണ മലയാളം AI ഉത്തരങ്ങൾക്കായി സെർവറിന്റെ .env ഫയലിൽ GEMINI_API_KEY സെറ്റ് ചെയ്യുക.',
  gu: 'ડેમો મોડ સક્રિય છે. સંપૂર્ણ ગુજરાતી AI જવાબો માટે સર્વરની .env ફાઇલમાં GEMINI_API_KEY સેટ કરો.',
};

export function normalizeLanguage(code) {
  return Object.prototype.hasOwnProperty.call(LANGUAGE_MAP, code) ? code : 'en';
}

export function getLanguageInstruction(code) {
  const lang = normalizeLanguage(code);
  if (lang === 'en') {
    return `CRITICAL LANGUAGE RULE: Write your ENTIRE response in SIMPLE, everyday English for a college student.
- Use short sentences (about 10-20 words each) and easy, common English words. Never use fancy or difficult vocabulary when a simple word works (say "use" not "utilize", "help" not "facilitate", "show" not "demonstrate", "start" not "initiate").
- Keep the standard exam technical term in bold, and immediately explain it in simple English in brackets or a short phrase (for example: **Osmosis** (water moving from a weak solution to a strong solution through a thin membrane)).
- Use a relatable daily-life example when it helps make an idea clearer, but do not force an example onto tiny factual or casual questions.
- Do NOT start with any greeting ("Hello", "Hi", "Namaste") or introduce yourself ("I am AURORE", "your academic copilot") on every message. Start directly with the answer.`;
  }
  const langName = LANGUAGE_MAP[lang];
  return `CRITICAL LANGUAGE RULE: Write your ENTIRE response in ${langName} using its native script, using simple, easy-to-understand everyday words suitable for a college student (not heavy literary language). You may include the standard English technical term in parentheses on first mention only if it helps exam writing. All headings, bullet points, explanations, options and answers MUST be in ${langName}. Do NOT start with a greeting or introduce yourself — start directly with the answer.`;
}

export function getDemoNotice(code) {
  const lang = normalizeLanguage(code);
  return DEMO_NOTICES[lang] || DEMO_NOTICES.en;
}
