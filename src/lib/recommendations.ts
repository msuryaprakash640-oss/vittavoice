// Rule-based insights from saved records and user goals. Integration point: swap generate()
// for a Gemini call that receives the same summary object. No medical advice or diagnosis.
import type { Lang } from "./i18n";
import { dayTotals, toISO, type State } from "./store";

export type RecCategory = "nutrition" | "exercise" | "daily" | "weekly";
export interface Rec { id: string; category: RecCategory; title: string; text: string; reason: string; action: string }
type L = Record<Lang, string>;
const pick = (l: L, lang: Lang) => l[lang];

export function generate(s: State, lang: Lang): Rec[] {
  const g = s.profile.goals;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return dayTotals(s, toISO(d)); });
  const rec = days.filter((d) => d.meals.length > 0);
  const today = days[0]!; const yday = days[1]!;
  const avg = (k: "protein" | "carbs" | "fat" | "fiber" | "calories") => rec.length ? rec.reduce((a, x) => a + x[k], 0) / rec.length : 0;
  const activeDays = days.filter((d) => d.minutes > 0).length;
  const walkMin = days.reduce((a, d) => a + d.acts.filter((x) => x.type === "walking").reduce((b, x) => b + x.durationMin, 0), 0);
  const runMin = days.reduce((a, d) => a + d.acts.filter((x) => x.type === "running").reduce((b, x) => b + x.durationMin, 0), 0);
  const foods = new Set(rec.flatMap((d) => d.meals.flatMap((m) => m.items.map((i) => i.name))));
  const out: Rec[] = [];
  const R = (id: string, category: RecCategory, title: L, text: L, reason: L, action: L) =>
    out.push({ id, category, title: pick(title, lang), text: pick(text, lang), reason: pick(reason, lang), action: pick(action, lang) });
  const n = (x: number) => Math.round(x);

  if (rec.length === 0 && days.every((d) => !d.hasData)) return [];

  if (rec.length) {
    const p = avg("protein");
    if (p < g.protein * 0.85) R("protein", "nutrition",
      { en: "Increase your protein intake", ta: "புரத அளவை அதிகரியுங்கள்", hi: "प्रोटीन बढ़ाएँ" },
      { en: "Your protein is below the goal you set.", ta: "நீங்கள் அமைத்த இலக்கை விட புரதம் குறைவாக உள்ளது.", hi: "आपका प्रोटीन आपके तय लक्ष्य से कम है।" },
      { en: `Average ${n(p)} g/day vs goal ${g.protein} g over ${rec.length} recorded days.`, ta: `${rec.length} நாட்களில் சராசரி ${n(p)} கி/நாள், இலக்கு ${g.protein} கி.`, hi: `${rec.length} दिनों में औसत ${n(p)} ग्रा/दिन, लक्ष्य ${g.protein} ग्रा।` },
      { en: "Add a protein source such as eggs, dal, paneer or curd to one more meal.", ta: "முட்டை, பருப்பு, பனீர் அல்லது தயிர் போன்றவற்றை இன்னொரு உணவில் சேர்க்கவும்.", hi: "एक और भोजन में अंडे, दाल, पनीर या दही जोड़ें।" });
    else R("protein-ok", "nutrition",
      { en: "Protein is on track", ta: "புரதம் சரியான அளவில் உள்ளது", hi: "प्रोटीन सही राह पर है" },
      { en: "You're close to your protein goal.", ta: "உங்கள் புரத இலக்கை நெருங்கியுள்ளீர்கள்.", hi: "आप अपने प्रोटीन लक्ष्य के क़रीब हैं।" },
      { en: `Average ${n(p)} g/day vs goal ${g.protein} g.`, ta: `சராசரி ${n(p)} கி/நாள், இலக்கு ${g.protein} கி.`, hi: `औसत ${n(p)} ग्रा/दिन, लक्ष्य ${g.protein} ग्रा।` },
      { en: "Keep spreading protein across breakfast, lunch and dinner.", ta: "காலை, மதியம், இரவு உணவுகளில் புரதத்தைப் பகிர்ந்து உண்ணுங்கள்.", hi: "नाश्ते, दोपहर और रात के भोजन में प्रोटीन बाँटते रहें।" });

    const fb = avg("fiber");
    if (fb < g.fiber * 0.8) R("fiber", "nutrition",
      { en: "Add more fibre", ta: "நார்ச்சத்தை அதிகரியுங்கள்", hi: "फाइबर बढ़ाएँ" },
      { en: "Fibre supports digestion and keeps you full longer.", ta: "நார்ச்சத்து செரிமானத்திற்கு உதவுகிறது.", hi: "फाइबर पाचन में मदद करता है।" },
      { en: `Average ${n(fb)} g/day vs goal ${g.fiber} g.`, ta: `சராசரி ${n(fb)} கி/நாள், இலக்கு ${g.fiber} கி.`, hi: `औसत ${n(fb)} ग्रा/दिन, लक्ष्य ${g.fiber} ग्रा।` },
      { en: "Include a bowl of salad, fruit or sambar with vegetables daily.", ta: "தினமும் சாலட், பழம் அல்லது காய்கறி சாம்பார் சேர்க்கவும்.", hi: "रोज़ सलाद, फल या सब्ज़ी वाला सांबर शामिल करें।" });

    const c = avg("carbs"); const share = avg("calories") ? (c * 4) / avg("calories") : 0;
    if (share > 0.62) R("carbs", "nutrition",
      { en: "Balance your carbohydrates", ta: "மாவுச்சத்தைச் சமநிலைப்படுத்துங்கள்", hi: "कार्बोहाइड्रेट संतुलित करें" },
      { en: "Most of your calories come from carbohydrates.", ta: "உங்கள் கலோரியின் பெரும்பகுதி மாவுச்சத்திலிருந்து வருகிறது.", hi: "आपकी ज़्यादातर कैलोरी कार्बोहाइड्रेट से आती है।" },
      { en: `About ${n(share * 100)}% of recorded calories are from carbs.`, ta: `பதிவான கலோரியில் சுமார் ${n(share * 100)}% மாவுச்சத்து.`, hi: `दर्ज कैलोरी का लगभग ${n(share * 100)}% कार्ब्स से है।` },
      { en: "Swap part of the rice or chapati portion for dal, vegetables or curd.", ta: "சாதம்/சப்பாத்தியின் ஒரு பகுதிக்குப் பதிலாக பருப்பு அல்லது காய்கறி சேர்க்கவும்.", hi: "चावल या रोटी का कुछ हिस्सा दाल, सब्ज़ी या दही से बदलें।" });

    if (foods.size < 8) R("variety", "nutrition",
      { en: "Try more food variety", ta: "பல்வேறு உணவுகளை முயற்சிக்கவும்", hi: "भोजन में विविधता लाएँ" },
      { en: "A varied plate covers more nutrients.", ta: "பல்வேறு உணவுகள் அதிக சத்துக்களைத் தரும்.", hi: "विविध भोजन से अधिक पोषक तत्व मिलते हैं।" },
      { en: `You logged ${foods.size} different foods this week.`, ta: `இந்த வாரம் ${foods.size} வகை உணவுகளைப் பதிவு செய்தீர்கள்.`, hi: `इस हफ़्ते आपने ${foods.size} तरह के भोजन दर्ज किए।` },
      { en: "Add one new vegetable or fruit to your meals this week.", ta: "இந்த வாரம் ஒரு புதிய காய்கறி அல்லது பழத்தைச் சேர்க்கவும்.", hi: "इस हफ़्ते एक नई सब्ज़ी या फल जोड़ें।" });
  }

  R("consistency", "exercise",
    activeDays >= 5 ? { en: "Great exercise consistency", ta: "சிறந்த உடற்பயிற்சி தொடர்ச்சி", hi: "बेहतरीन व्यायाम निरंतरता" } : { en: "Build a steadier routine", ta: "நிலையான பழக்கத்தை உருவாக்குங்கள்", hi: "नियमित दिनचर्या बनाएँ" },
    { en: "Regular movement matters more than occasional long sessions.", ta: "எப்போதாவது நீண்ட பயிற்சியை விட தினசரி இயக்கம் முக்கியம்.", hi: "कभी-कभार लंबे सत्र से ज़्यादा नियमित गतिविधि ज़रूरी है।" },
    { en: `You were active on ${activeDays} of the last 7 days.`, ta: `கடந்த 7 நாட்களில் ${activeDays} நாட்கள் சுறுசுறுப்பாக இருந்தீர்கள்.`, hi: `पिछले 7 में से ${activeDays} दिन आप सक्रिय रहे।` },
    { en: `Aim for ${g.exerciseMin} minutes on at least 5 days.`, ta: `குறைந்தது 5 நாட்கள் ${g.exerciseMin} நிமிடங்கள் இலக்கு வையுங்கள்.`, hi: `कम से कम 5 दिन ${g.exerciseMin} मिनट का लक्ष्य रखें।` });

  if (walkMin + runMin > 0) R("walkrun", "exercise",
    { en: "Walking & running", ta: "நடை மற்றும் ஓட்டம்", hi: "चलना और दौड़ना" },
    { en: "Your cardio minutes this week.", ta: "இந்த வாரத்தின் கார்டியோ நிமிடங்கள்.", hi: "इस हफ़्ते के कार्डियो मिनट।" },
    { en: `${walkMin} min walking and ${runMin} min running in 7 days.`, ta: `7 நாட்களில் ${walkMin} நிமிடம் நடை, ${runMin} நிமிடம் ஓட்டம்.`, hi: `7 दिनों में ${walkMin} मिनट चलना और ${runMin} मिनट दौड़ना।` },
    { en: "Add a 10-minute walk after lunch or dinner on rest days.", ta: "ஓய்வு நாட்களில் உணவுக்குப் பின் 10 நிமிட நடை சேர்க்கவும்.", hi: "आराम के दिनों में भोजन के बाद 10 मिनट टहलें।" });

  R("today", "daily",
    { en: "Today so far", ta: "இன்று இதுவரை", hi: "आज अब तक" },
    { en: "A quick summary of today's records.", ta: "இன்றைய பதிவுகளின் சுருக்கம்.", hi: "आज के रिकॉर्ड का सारांश।" },
    { en: `${n(today.calories)} kcal eaten, ${n(today.protein)} g protein, ${today.minutes} min exercise (yesterday: ${n(yday.calories)} kcal, ${yday.minutes} min).`, ta: `${n(today.calories)} கலோரி, ${n(today.protein)} கி புரதம், ${today.minutes} நிமிட உடற்பயிற்சி (நேற்று: ${n(yday.calories)} கலோரி, ${yday.minutes} நிமிடம்).`, hi: `${n(today.calories)} कैलोरी, ${n(today.protein)} ग्रा प्रोटीन, ${today.minutes} मिनट व्यायाम (कल: ${n(yday.calories)} कैलोरी, ${yday.minutes} मिनट)।` },
    today.meals.length < 3 ? { en: "Remember to log your remaining meals for accurate insights.", ta: "துல்லியமான நுண்ணறிவுக்கு மீதமுள்ள உணவுகளைப் பதிவு செய்யுங்கள்.", hi: "सटीक जानकारी के लिए बाकी भोजन भी दर्ज करें।" } : { en: "Nice logging today — keep it up.", ta: "இன்று நன்றாகப் பதிவு செய்தீர்கள்.", hi: "आज अच्छी तरह दर्ज किया — जारी रखें।" });

  if (rec.length >= 2) R("week", "weekly",
    { en: "Weekly pattern", ta: "வாராந்திர போக்கு", hi: "साप्ताहिक रुझान" },
    { en: "How your week compares with your goals.", ta: "உங்கள் வாரம் இலக்குகளுடன் ஒப்பீடு.", hi: "आपका हफ़्ता लक्ष्यों की तुलना में।" },
    { en: `Average ${n(avg("calories"))} kcal/day vs goal ${g.calories}; ${rec.length} days with meals logged.`, ta: `சராசரி ${n(avg("calories"))} கலோரி/நாள், இலக்கு ${g.calories}; ${rec.length} நாட்கள் பதிவு.`, hi: `औसत ${n(avg("calories"))} कैलोरी/दिन, लक्ष्य ${g.calories}; ${rec.length} दिन दर्ज।` },
    { en: "Log every meal for a full week to unlock clearer trends.", ta: "தெளிவான போக்குகளுக்கு ஒரு முழு வாரம் பதிவு செய்யுங்கள்.", hi: "स्पष्ट रुझानों के लिए पूरे हफ़्ते हर भोजन दर्ज करें।" });

  return out;
}
