import { Injectable, computed, inject, signal } from '@angular/core';
import { RECIPES, ingredient } from '../data/recipes';
import { CATEGORIES, Recipe, ShoppingItem, ShoppingSection } from '../models/meal.model';
import { StorageService } from './storage.service';

const PLAN_KEY = 'meal-planner-plan';

export const FACTORS = [1, 2, 0.5];
export type ScreenState = 'pick' | 'list';

interface SavedPlan {
  screen: ScreenState;
  /** How many times each chosen recipe is made, per recipe id. */
  chosen: Record<string, number>;
  /** When the first recipe was chosen. Plans saved by earlier versions don't have it. */
  started?: number;
}

export interface ChosenRecipe {
  recipe: Recipe;
  factor: number;
}

/** The chosen recipes and the shopping list they add up to, remembered between visits. */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly storage = inject(StorageService);
  private readonly plan = signal<SavedPlan>(this.load());

  readonly chosen = computed<ChosenRecipe[]>(() =>
    RECIPES.filter((r) => this.isChosen(r.id)).map((recipe) => ({
      recipe,
      factor: this.plan().chosen[recipe.id],
    }))
  );

  /** How many times each chosen recipe is made, per recipe id. */
  readonly factors = computed(() => this.plan().chosen);

  readonly started = computed(() => this.plan().started);

  /** An empty plan has no list to show. */
  readonly screenState = computed<ScreenState>(() =>
    this.chosen().length > 0 ? this.plan().screen : 'pick'
  );

  /** One line per ingredient, grouped in the order of `CATEGORIES`. */
  readonly sections = computed<ShoppingSection[]>(() => {
    const amounts = new Map<string, number>();
    for (const { recipe, factor } of this.chosen()) {
      for (const [id, amount] of Object.entries(recipe.ingredients)) {
        amounts.set(id, (amounts.get(id) ?? 0) + amount * factor);
      }
    }
    const items = [...amounts].map(([id, amount]) => ({ ingredient: ingredient(id), amount }));
    return CATEGORIES.map((category) => ({
      category,
      items: items.filter((i) => i.ingredient.category === category),
    })).filter((section) => section.items.length > 0);
  });

  isChosen(recipeId: string): boolean {
    return Object.hasOwn(this.plan().chosen, recipeId);
  }

  toggleRecipe(recipeId: string): void {
    const { [recipeId]: factor, ...others } = this.plan().chosen;
    const started = this.chosen().length === 0 ? Date.now() : this.started();
    this.choose(factor === undefined ? { ...others, [recipeId]: 1 } : others, started);
  }

  /** Replaces the chosen recipes. Without any there is no list to show, so that screen closes. */
  choose(factors: Record<string, number>, started?: number): void {
    const any = Object.keys(factors).length > 0;
    this.update({
      screen: any ? this.plan().screen : 'pick',
      chosen: factors,
      started: any ? started : undefined,
    });
  }

  cycleFactor(recipeId: string): void {
    const { chosen } = this.plan();
    const next = FACTORS[(FACTORS.indexOf(chosen[recipeId]) + 1) % FACTORS.length];
    this.update({ chosen: { ...chosen, [recipeId]: next } });
  }

  show(screen: ScreenState): void {
    this.update({ screen });
  }

  clear(): void {
    this.choose({});
  }

  private update(change: Partial<SavedPlan>): void {
    this.plan.update((plan) => ({ ...plan, ...change }));
    this.storage.write(PLAN_KEY, JSON.stringify(this.plan()));
  }

  /** Keeps what still makes sense: recipes can be gone since the last visit. */
  private load(): SavedPlan {
    let saved: Partial<SavedPlan> | null = null;
    try {
      saved = JSON.parse(this.storage.read(PLAN_KEY) ?? 'null');
    } catch {
      // Not ours, or damaged: start over
    }
    const chosen = Object.entries(saved?.chosen ?? {}).filter(
      ([id, factor]) => FACTORS.includes(factor) && RECIPES.some((r) => r.id === id)
    );
    const started = saved?.started;
    const isTime = typeof started === 'number' && !Number.isNaN(new Date(started).getTime());
    return {
      screen: saved?.screen === 'list' ? 'list' : 'pick',
      chosen: Object.fromEntries(chosen),
      started: isTime && chosen.length > 0 ? started : undefined,
    };
  }
}
