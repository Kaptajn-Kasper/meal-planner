import ingredientsData from '../../assets/data/ingredients.json';
import recipesData from '../../assets/data/recipes.json';
import { Ingredient, Recipe } from '../models/meal.model';

export const RECIPES = recipesData as unknown as Recipe[];
export const INGREDIENTS = ingredientsData as Ingredient[];

const ingredientsById = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function ingredient(id: string): Ingredient {
  const found = ingredientsById.get(id);
  if (!found) throw new Error(`Unknown ingredient: ${id}`);
  return found;
}
