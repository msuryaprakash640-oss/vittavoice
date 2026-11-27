// Nutrition reference values (approximate, per one unit). Integration point: replace
// lookupFood with a nutrition database / Gemini extraction in the backend phase.
import type { FoodItem, MealType } from "./store";
import { uid } from "./store";

interface Ref { name: string; unit: string; kcal: number; p: number; c: number; f: number; fb: number; aliases: string[] }
export const FOOD_REFS: Ref[] = [
  { name: "Idli", unit: "piece", kcal: 58, p: 2, c: 12, f: 0.4, fb: 0.6, aliases: ["idli", "idlis", "idly", "இட்லி", "इडली"] },
  { name: "Dosa", unit: "piece", kcal: 168, p: 3.9, c: 29, f: 3.7, fb: 1, aliases: ["dosa", "dosas", "dosai", "தோசை", "डोसा"] },
  { name: "Sambar", unit: "bowl", kcal: 130, p: 6, c: 18, f: 4, fb: 4.5, aliases: ["sambar", "சாம்பார்", "सांबर"] },
  { name: "Chutney", unit: "tbsp", kcal: 35, p: 0.6, c: 2, f: 2.8, fb: 0.8, aliases: ["chutney", "சட்னி", "चटनी"] },
  { name: "Boiled egg", unit: "piece", kcal: 78, p: 6.3, c: 0.6, f: 5.3, fb: 0, aliases: ["boiled egg", "boiled eggs", "egg", "eggs", "முட்டை", "अंडे", "अंडा"] },
  { name: "Chapati", unit: "piece", kcal: 104, p: 3, c: 18, f: 2.5, fb: 2.4, aliases: ["chapati", "chapatis", "chapathi", "roti", "rotis", "சப்பாத்தி", "रोटी", "चपाती"] },
  { name: "Dal", unit: "bowl", kcal: 150, p: 9, c: 20, f: 3.5, fb: 5, aliases: ["dal", "daal", "paruppu", "பருப்பு", "दाल"] },
  { name: "Milk", unit: "glass", kcal: 150, p: 8, c: 12, f: 8, fb: 0, aliases: ["milk", "பால்", "दूध"] },
  { name: "Rice", unit: "cup", kcal: 205, p: 4.3, c: 45, f: 0.4, fb: 0.6, aliases: ["rice", "sadam", "சாதம்", "அரிசி", "चावल"] },
  { name: "Curd", unit: "bowl", kcal: 98, p: 5.5, c: 7, f: 5, fb: 0, aliases: ["curd", "yogurt", "தயிர்", "दही"] },
  { name: "Banana", unit: "piece", kcal: 105, p: 1.3, c: 27, f: 0.4, fb: 3.1, aliases: ["banana", "bananas", "வாழைப்பழம்", "केला", "केले"] },
  { name: "Apple", unit: "piece", kcal: 95, p: 0.5, c: 25, f: 0.3, fb: 4.4, aliases: ["apple", "apples", "ஆப்பிள்", "सेब"] },
  { name: "Upma", unit: "bowl", kcal: 250, p: 6, c: 38, f: 8, fb: 3, aliases: ["upma", "உப்புமா", "उपमा"] },
  { name: "Poha", unit: "bowl", kcal: 250, p: 5, c: 45, f: 6, fb: 2.5, aliases: ["poha", "पोहा"] },
  { name: "Paneer", unit: "100 g", kcal: 265, p: 18, c: 3.6, f: 20, fb: 0, aliases: ["paneer", "பனீர்", "पनीर"] },
  { name: "Chicken curry", unit: "bowl", kcal: 290, p: 25, c: 8, f: 17, fb: 1.5, aliases: ["chicken curry", "chicken", "சிக்கன்", "चिकन"] },
  { name: "Tea", unit: "cup", kcal: 70, p: 2, c: 10, f: 2.5, fb: 0, aliases: ["tea", "chai", "டீ", "தேநீர்", "चाय"] },
  { name: "Coffee", unit: "cup", kcal: 80, p: 2.5, c: 10, f: 3, fb: 0, aliases: ["coffee", "காபி", "कॉफी", "कॉफ़ी"] },
  { name: "Vada", unit: "piece", kcal: 97, p: 3.5, c: 9, f: 5.5, fb: 1.5, aliases: ["vada", "vadai", "வடை", "वड़ा"] },
  { name: "Pongal", unit: "bowl", kcal: 280, p: 7, c: 40, f: 10, fb: 2, aliases: ["pongal", "பொங்கல்"] },
  { name: "Vegetable salad", unit: "bowl", kcal: 60, p: 2, c: 11, f: 0.5, fb: 3.5, aliases: ["salad", "சாலட்", "सलाद"] },
  { name: "Oats", unit: "bowl", kcal: 150, p: 5, c: 27, f: 2.5, fb: 4, aliases: ["oats", "ஓட்ஸ்", "ओट्स"] },
];

const NUMS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5,
  ஒரு: 1, ஒன்று: 1, இரண்டு: 2, ரெண்டு: 2, மூன்று: 3, நான்கு: 4, ஐந்து: 5, அரை: 0.5,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, आधा: 0.5,
};

export function refFor(name: string) {
  const n = name.trim().toLowerCase();
  return FOOD_REFS.find((r) => r.name.toLowerCase() === n || r.aliases.includes(n));
}

export function computeItem(name: string, qty: number, unit: string, id = uid()): FoodItem {
  const r = refFor(name);
  if (!r || r.unit !== unit) {
    return { id, name, qty, unit, calories: null, protein: null, carbs: null, fat: null, fiber: null };
  }
  const k = (v: number) => Math.round(v * qty * 10) / 10;
  return { id, name: r.name, qty, unit, calories: Math.round(r.kcal * qty), protein: k(r.p), carbs: k(r.c), fat: k(r.f), fiber: k(r.fb) };
}

export function detectMealType(text: string): MealType {
  const s = text.toLowerCase();
  if (/breakfast|morning|காலை|नाश्ते|सुबह/.test(s)) return "breakfast";
  if (/lunch|afternoon|மதிய|दोपहर/.test(s)) return "lunch";
  if (/dinner|night|இரவு|रात/.test(s)) return "dinner";
  if (/snack|சிற்றுண்டி|स्नैक/.test(s)) return "snack";
  const h = new Date().getHours();
  return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snack" : "dinner";
}

/** Offline demo extractor. Finds known foods and the number word/digit preceding them. */
export function extractFoods(text: string): FoodItem[] {
  const tokens = text.toLowerCase().replace(/[.,!?।]/g, " ").split(/\s+/).filter(Boolean);
  const out: FoodItem[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    const two = tokens[i] + " " + (tokens[i + 1] ?? "");
    const ref = FOOD_REFS.find((r) => r.aliases.includes(two)) ?? FOOD_REFS.find((r) => r.aliases.includes(tokens[i]!));
    if (!ref || seen.has(ref.name)) continue;
    let qty = 1;
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      const t = tokens[j]!;
      const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : NUMS[t];
      if (n != null) { qty = n; break; }
    }
    seen.add(ref.name);
    out.push(computeItem(ref.name, qty, ref.unit));
  }
  return out;
}
