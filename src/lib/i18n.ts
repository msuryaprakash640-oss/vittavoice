import { useProfile } from "./store";
import { uiText } from './ui-copy';

export type Lang = "en" | "ta" | "hi";
export const LANGS: { code: Lang; label: string; native: string; speech: string }[] = [
  { code: "en", label: "English", native: "English", speech: "en-IN" },
  { code: "ta", label: "Tamil", native: "தமிழ்", speech: "ta-IN" },
  { code: "hi", label: "Hindi", native: "हिन्दी", speech: "hi-IN" },
];
export const speechCode = (l: Lang) => LANGS.find((x) => x.code === l)?.speech ?? "en-IN";

const dict = {
  dashboard: { en: "Dashboard", ta: "முகப்பு", hi: "डैशबोर्ड" },
  food: { en: "Food Tracker", ta: "உணவு பதிவு", hi: "भोजन ट्रैकर" },
  exercise: { en: "Exercise Tracker", ta: "உடற்பயிற்சி", hi: "व्यायाम ट्रैकर" },
  history: { en: "History", ta: "வரலாறு", hi: "इतिहास" },
  analytics: { en: "Analytics", ta: "பகுப்பாய்வு", hi: "विश्लेषण" },
  recommendations: { en: "AI Recommendations", ta: "AI பரிந்துரைகள்", hi: "AI सुझाव" },
  settings: { en: "Settings", ta: "அமைப்புகள்", hi: "सेटिंग्स" },
  tagline: { en: "Your Health, Your Voice.", ta: "உங்கள் ஆரோக்கியம், உங்கள் குரல்.", hi: "आपका स्वास्थ्य, आपकी आवाज़।" },
  intro: {
    en: "Speak or type what you eat and how you move. VitaVoice turns it into clear nutrition and activity insights.",
    ta: "நீங்கள் சாப்பிடுவதையும் செய்யும் உடற்பயிற்சியையும் பேசுங்கள் அல்லது எழுதுங்கள். VitaVoice அதைத் தெளிவான நுண்ணறிவாக மாற்றும்.",
    hi: "आप क्या खाते हैं और कितना चलते हैं, बोलिए या लिखिए। VitaVoice उसे साफ़ पोषण और गतिविधि जानकारी में बदल देता है।",
  },
  getStarted: { en: "Get Started", ta: "தொடங்குங்கள்", hi: "शुरू करें" },
  chooseLang: { en: "Choose your language", ta: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்", hi: "अपनी भाषा चुनें" },
  morning: { en: "Good morning!", ta: "காலை வணக்கம்!", hi: "सुप्रभात!" },
  afternoon: { en: "Good afternoon!", ta: "மதிய வணக்கம்!", hi: "नमस्कार!" },
  evening: { en: "Good evening!", ta: "மாலை வணக்கம்!", hi: "शुभ संध्या!" },
  checkProgress: { en: "Let's check your health progress.", ta: "உங்கள் ஆரோக்கிய முன்னேற்றத்தைப் பார்ப்போம்.", hi: "आइए आपकी सेहत की प्रगति देखें।" },
  caloriesConsumed: { en: "Calories Consumed", ta: "உட்கொண்ட கலோரி", hi: "ली गई कैलोरी" },
  caloriesBurned: { en: "Calories Burned", ta: "எரித்த கலோரி", hi: "बर्न कैलोरी" },
  protein: { en: "Protein", ta: "புரதம்", hi: "प्रोटीन" },
  carbs: { en: "Carbohydrates", ta: "மாவுச்சத்து", hi: "कार्बोहाइड्रेट" },
  fat: { en: "Fat", ta: "கொழுப்பு", hi: "वसा" },
  fiber: { en: "Fibre", ta: "நார்ச்சத்து", hi: "फाइबर" },
  exerciseDuration: { en: "Exercise Duration", ta: "உடற்பயிற்சி நேரம்", hi: "व्यायाम अवधि" },
  logFood: { en: "Log Food", ta: "உணவைப் பதிவு செய்", hi: "भोजन दर्ज करें" },
  logExercise: { en: "Log Exercise", ta: "உடற்பயிற்சியைப் பதிவு செய்", hi: "व्यायाम दर्ज करें" },
  breakfast: { en: "Breakfast", ta: "காலை உணவு", hi: "नाश्ता" },
  lunch: { en: "Lunch", ta: "மதிய உணவு", hi: "दोपहर का भोजन" },
  dinner: { en: "Dinner", ta: "இரவு உணவு", hi: "रात का भोजन" },
  snack: { en: "Snacks", ta: "சிற்றுண்டி", hi: "नाश्ता (स्नैक्स)" },
  foodPrompt: { en: "Tell us what you ate today. You can speak naturally.", ta: "இன்று என்ன சாப்பிட்டீர்கள் என்று சொல்லுங்கள். இயல்பாகப் பேசலாம்.", hi: "बताइए आज आपने क्या खाया। आप सहज रूप से बोल सकते हैं।" },
  exercisePrompt: { en: "Tell us how you moved today.", ta: "இன்று என்ன உடற்பயிற்சி செய்தீர்கள் என்று சொல்லுங்கள்.", hi: "बताइए आज आपने कौन सा व्यायाम किया।" },
} as const;

export type TKey = keyof typeof dict;
export function translate(lang: Lang, key: TKey) {
  return dict[key][lang] ?? dict[key].en;
}
export function useT() {
  const { profile } = useProfile();
  const lang = profile.language;
  return { lang, t: (k: TKey) => translate(lang, k) };
}
export function useText(language?: Lang) {
  const { profile } = useProfile();
  return (text: string) => uiText(language ?? profile.language, text);
}
