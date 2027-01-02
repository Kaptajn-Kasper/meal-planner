import type { Language } from '../services/language.service';

export type LocalizedText = Record<Language, string>;

export const CATEGORIES = ['produce', 'chilled', 'bread', 'pantry'] as const;
export type Category = (typeof CATEGORIES)[number];

export const UNITS = [
  'g', 'ml', 'dl', 'tsp', 'tbsp', 'piece', 'clove', 'stalk', 'bag', 'pack', 'tin', 'jar',
] as const;
export type Unit = (typeof UNITS)[number];

/** Main ingredients that recipes are grouped by. */
export const MAINS = ['chicken', 'beef', 'pork', 'meatless'] as const;
export type Main = (typeof MAINS)[number];

export interface Ingredient {
  id: string;
  name: LocalizedText;
  /** Every recipe measures the ingredient in this unit, so amounts can be added up. */
  unit: Unit;
  category: Category;
}

export interface Recipe {
  /** Saved in the browser as part of the plan: changing it drops the recipe from people's plans. */
  id: string;
  name: LocalizedText;
  main: Main;
  /** Where the recipe comes from, if not from the family. */
  source?: string;
  /** The recipe itself, if it is on the web. */
  url?: string;
  /** How many people these amounts feed, if known: the source can be for another number. */
  servings?: number;
  /** Amount per ingredient id. */
  ingredients: Record<string, number>;
}

export interface ShoppingItem {
  ingredient: Ingredient;
  amount: number;
}

export interface ShoppingSection {
  category: Category;
  items: ShoppingItem[];
}
