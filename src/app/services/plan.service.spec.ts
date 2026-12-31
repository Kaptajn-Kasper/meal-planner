import { TestBed } from '@angular/core/testing';
import { PlanService } from './plan.service';

describe('PlanService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(PlanService);
  };
  const item = (plan: PlanService, id: string) =>
    plan.sections().flatMap((s) => s.items).find((i) => i.ingredient.id === id)!;

  beforeEach(() => localStorage.clear());

  it('adds up ingredients across recipes', () => {
    const plan = create();
    plan.toggleRecipe('lasagne'); // 3 cloves of garlic, 1 onion
    plan.toggleRecipe('moussaka'); // 4 cloves of garlic, 1 onion
    expect(item(plan, 'garlic').amount).toBe(7);
    expect(item(plan, 'onion').amount).toBe(2);

    plan.toggleRecipe('lasagne');
    expect(item(plan, 'garlic').amount).toBe(4);
  });

  it('groups the list by category, without empty groups', () => {
    const plan = create();
    plan.toggleRecipe('lasagne'); // Has no bread
    expect(plan.sections().map((s) => s.category)).toEqual(['produce', 'chilled', 'pantry']);
  });

  it('makes a recipe once, twice or half', () => {
    const plan = create();
    plan.toggleRecipe('lasagne');
    const amounts = [1, 2, 3].map(() => {
      plan.cycleFactor('lasagne');
      return item(plan, 'garlic').amount;
    });
    expect(amounts).toEqual([6, 1.5, 3]);
  });

  it('unticks an ingredient when more is needed, not when less is', () => {
    const plan = create();
    plan.toggleRecipe('lasagne');
    plan.toggleRecipe('moussaka');
    plan.toggleBought(item(plan, 'garlic'));
    expect(plan.isBought(item(plan, 'garlic'))).toBe(true);

    plan.toggleRecipe('lasagne');
    expect(plan.isBought(item(plan, 'garlic'))).toBe(true);
    plan.cycleFactor('moussaka');
    expect(plan.isBought(item(plan, 'garlic'))).toBe(false);
  });

  it('counts what is left to buy', () => {
    const plan = create();
    plan.toggleRecipe('spaghetti-meat-sauce'); // 6 ingredients
    plan.toggleBought(item(plan, 'garlic'));
    expect(plan.remaining()).toBe(5);
    plan.toggleBought(item(plan, 'garlic'));
    expect(plan.remaining()).toBe(6);
  });

  it('remembers the plan until it is cleared', () => {
    const plan = create();
    plan.toggleRecipe('lasagne');
    plan.cycleFactor('lasagne');
    plan.toggleBought(item(plan, 'garlic'));
    plan.show('list');

    const restored = create();
    expect(restored.screenState()).toBe('list');
    expect(restored.chosen().map((c) => [c.recipe.id, c.factor])).toEqual([['lasagne', 2]]);
    expect(restored.isBought(item(restored, 'garlic'))).toBe(true);

    restored.clear();
    expect(create().chosen()).toEqual([]);
    expect(create().screenState()).toBe('pick');
  });

  it('ignores saved values it does not know', () => {
    for (const saved of ['not json', '7', '{"chosen": {"gone": 1, "lasagne": 99}, "screen": "list"}']) {
      localStorage.setItem('meal-planner-plan', saved);
      const plan = create();
      expect(plan.chosen()).toEqual([]);
      expect(plan.screenState()).toBe('pick');
    }
  });
});
