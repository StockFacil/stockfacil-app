// AI-assisted interface (Unit 5) — technical prototype.
//
// Generates a product description suggestion from the product name and category.
// It runs entirely in the browser with rules and templates, so it needs no API key,
// has no cost and sends no data outside the app.
//
// Documented limitations (see docs/ui-ux.md):
// - It does not "understand" the product: it recognizes sizes (500 ml, 1 L, 150 g, x2)
//   and a fixed list of keywords per category.
// - Unknown products get a generic description that the user should edit.
// - It only writes in English and never checks facts (ingredients, brand, etc.).
// A production version could call a language model through a server route,
// keeping the API key in .env and letting the user review the text before saving.

export interface DescriptionSuggestion {
  text: string;
  /** 0–1: how many signals the generator recognized. Low values mean "please review". */
  confidence: number;
  signals: string[];
}

const categoryPhrases: Record<string, { use: string; tip: string }> = {
  beverages: { use: "a refreshing drink for everyday consumption", tip: "Store in a cool place; serve chilled." },
  snacks: { use: "a quick snack for any time of day", tip: "Keep the package closed after opening." },
  dairy: { use: "a dairy product for breakfast and cooking", tip: "Keep refrigerated between 2 °C and 6 °C." },
  cleaning: { use: "a household cleaning product", tip: "Keep out of reach of children; follow the label instructions." },
};

const keywordHints: [RegExp, string][] = [
  [/water/i, "Natural mineral water with no added sugar."],
  [/juice/i, "Fruit juice, ideal for breakfast."],
  [/cola|soda/i, "Carbonated soft drink."],
  [/tea/i, "Ready-to-drink iced tea."],
  [/chip/i, "Crispy potato chips."],
  [/cookie/i, "Sweet baked cookies."],
  [/peanut|nut/i, "Roasted nuts, a source of protein."],
  [/candy|gumm/i, "Fruit-flavored candy."],
  [/milk/i, "Whole milk, a source of calcium."],
  [/cheese/i, "Fresh cheese with a mild flavor."],
  [/yogurt/i, "Creamy fruit yogurt."],
  [/soap|detergent/i, "Removes grease and dirt effectively."],
  [/bleach/i, "Disinfects and whitens surfaces."],
  [/towel|paper/i, "Absorbent paper for kitchen and cleaning."],
];

const sizePattern = /(\d+(?:[.,]\d+)?)\s?(ml|l|g|kg)\b|x\s?(\d+)/i;

export function describeProduct(name: string, categoryName?: string): DescriptionSuggestion {
  const cleanName = name.trim();
  const signals: string[] = [];
  const parts: string[] = [];

  const hint = keywordHints.find(([pattern]) => pattern.test(cleanName));
  if (hint) {
    parts.push(hint[1]);
    signals.push("keyword");
  }

  const size = cleanName.match(sizePattern);
  if (size) {
    const text = size[3] ? `Pack of ${size[3]} units.` : `Presentation: ${size[1]} ${size[2].toLowerCase() === "l" ? "L" : size[2].toLowerCase()}.`;
    parts.push(text);
    signals.push("size");
  }

  const category = categoryName ? categoryPhrases[categoryName.trim().toLowerCase()] : undefined;
  if (category) {
    parts.unshift(`${cleanName || "This product"} is ${category.use}.`);
    parts.push(category.tip);
    signals.push("category");
  } else {
    parts.unshift(`${cleanName || "This product"} is available in our store.`);
  }

  return {
    text: parts.join(" ").slice(0, 500),
    confidence: signals.length / 3,
    signals,
  };
}
