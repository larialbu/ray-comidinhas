export type GoalType = "emagrecimento" | "manutencao" | "hipertrofia";
export type MealCategory = "cafe" | "almoco" | "jantar" | "lanche";
export type MealStatus = "planned" | "done" | "skipped_out";

export interface Profile {
  id: string;
  display_name: string;
  goal: GoalType;
  daily_kcal_target: number;
  daily_protein_target: number;
  weekly_budget_brl: number;
  servings_default: number;
  restrictions: string[];
  loved_ingredients: string[];
  avoided_ingredients: string[];
  kitchen_equipment: string[];
  included_meals: MealCategory[];
  streak_days: number;
}

export interface RecipeIngredient {
  name: string;
  grams: number;
  household_measure: string;
  aisle: string;
  kcal: number;
  protein_g: number;
  carbs_g?: number;
  fat_g?: number;
  estimated_food_cost: number;
  estimated_pack_cost: number;
}

export interface MealRecipePayload {
  slot_id: string;
  recipe_id: string;
  category: MealCategory;
  title: string;
  prep_time_min: number;
  repeat_count: number;
  status: MealStatus;
  is_favorite: boolean;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface PlanDay {
  day_index: number;
  date: string;
  total_kcal: number;
  total_protein_g: number;
  meals: MealRecipePayload[];
}

export interface WeeklyPlanPayload {
  id: string;
  week_start: string;
  estimated_food_cost: number;
  estimated_checkout_cost: number;
  days: PlanDay[];
}

export interface ShoppingItem {
  id?: string;
  plan_id?: string;
  name: string;
  aisle: string;
  total_grams: number;
  household_measure: string;
  estimated_food_cost: number;
  estimated_pack_cost: number;
  is_checked: boolean;
  is_manual: boolean;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
