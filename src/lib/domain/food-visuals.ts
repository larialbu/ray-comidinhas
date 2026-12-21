import type { MealCategory } from "@/lib/types/domain";

const RECIPE_EMOJI_RULES: [RegExp, string, string][] = [
  [/mingau|aveia|granola|iogurte|bowl/i, "🥣", "from-[#F7E8CC] to-[#EDE2CC]"],
  [/frango|sobrecoxa|peito de frango/i, "🍗", "from-[#F7E3D4] to-[#EFE0D1]"],
  [/carne|patinho|bife|alcatra|hambúrguer|moída/i, "🥩", "from-[#F2D9D5] to-[#EBDFDC]"],
  [/peixe|tilápia|salmão|atum|camarão/i, "🐟", "from-[#DDE9E1] to-[#D4E3DC]"],
  [/ovo|omelete|mexido|crepioca|tapioca/i, "🍳", "from-[#F9ECCB] to-[#F3E6C4]"],
  [/salada|folhas|legumes|abobrinha|brócolis/i, "🥗", "from-[#DDE9E1] to-[#CFE2D6]"],
  [/macarrão|espaguete|massa|panqueca|nhoque/i, "🍝", "from-[#F7E5C8] to-[#EFE0C9]"],
  [/arroz|risoto|feijão|marmita/i, "🍛", "from-[#F5E6CC] to-[#EAE0CC]"],
  [/vitamina|shake|smoothie|suco/i, "🥤", "from-[#E3EBDD] to-[#D7E3CF]"],
  [/sanduíche|pão|wrap|torrada|misto/i, "🥪", "from-[#F5E8CE] to-[#ECE1CA]"],
  [/sopa|caldo|creme/i, "🍲", "from-[#F4E1CD] to-[#EBD8C5]"],
];

const CATEGORY_FALLBACK: Record<MealCategory, [string, string]> = {
  cafe: ["🥣", "from-[#F7E8CC] to-[#EDE2CC]"],
  almoco: ["🍛", "from-[#DDE9E1] to-[#CFE2D6]"],
  jantar: ["🥗", "from-[#DDE9E1] to-[#D4E3DC]"],
  lanche: ["🍌", "from-[#F9ECCB] to-[#F3E6C4]"],
};

export function getRecipeVisual(title: string, category: MealCategory): {
  emoji: string;
  gradient: string;
} {
  for (const [pattern, emoji, gradient] of RECIPE_EMOJI_RULES) {
    if (pattern.test(title)) {
      return { emoji, gradient };
    }
  }
  const [emoji, gradient] = CATEGORY_FALLBACK[category];
  return { emoji, gradient };
}

const INGREDIENT_EMOJI_RULES: [RegExp, string][] = [
  [/banana/i, "🍌"],
  [/maçã/i, "🍎"],
  [/morango/i, "🍓"],
  [/limão/i, "🍋"],
  [/abacate/i, "🥑"],
  [/tomate/i, "🍅"],
  [/cebola/i, "🧅"],
  [/alho/i, "🧄"],
  [/vagem|ervilha/i, "🫛"],
  [/cenoura/i, "🥕"],
  [/pimentão/i, "🫑"],
  [/batata/i, "🥔"],
  [/brócolis/i, "🥦"],
  [/alface|espinafre|couve|rúcula/i, "🥬"],
  [/frango/i, "🍗"],
  [/carne|patinho|bife|acém/i, "🥩"],
  [/peixe|tilápia|salmão|atum/i, "🐟"],
  [/ovo/i, "🥚"],
  [/leite|iogurte|queijo|requeijão/i, "🥛"],
  [/aveia|arroz|feijão|farinha/i, "🌾"],
  [/pão|torrada/i, "🍞"],
  [/azeite|óleo/i, "🫒"],
  [/mel/i, "🍯"],
  [/chocolate|cacau/i, "🍫"],
  [/café/i, "☕"],
];

export function getIngredientEmoji(name: string): string {
  for (const [pattern, emoji] of INGREDIENT_EMOJI_RULES) {
    if (pattern.test(name)) return emoji;
  }
  return "🧺";
}
