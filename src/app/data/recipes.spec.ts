import da from '../../assets/i18n/da.json';
import en from '../../assets/i18n/en.json';
import { CATEGORIES, MAINS, UNITS } from '../models/meal.model';
import { INGREDIENTS, RECIPES, ingredient } from './recipes';

describe('recipe data', () => {
  const unique = (ids: string[]) => new Set(ids).size === ids.length;

  it('has unique ids and a name in both languages', () => {
    for (const list of [RECIPES, INGREDIENTS]) {
      expect(unique(list.map((x) => x.id))).toBe(true);
      for (const { name } of list) expect(name.da && name.en).toBeTruthy();
    }
  });

  it('has a known main ingredient and safe links', () => {
    for (const { main, url } of RECIPES) {
      expect(MAINS).toContain(main);
      if (url) expect(url).toMatch(/^https:\/\/\S+$/);
    }
  });

  it('feeds a whole number of people, where that is known', () => {
    for (const { servings } of RECIPES) {
      if (servings !== undefined) expect(Number.isInteger(servings) && servings > 0).toBe(true);
    }
  });

  it('only uses known ingredients, in positive amounts', () => {
    for (const recipe of RECIPES) {
      const entries = Object.entries(recipe.ingredients);
      expect(entries.length).toBeGreaterThan(0);
      for (const [id, amount] of entries) {
        expect(() => ingredient(id)).not.toThrow();
        expect(amount).toBeGreaterThan(0);
      }
    }
  });

  it('only uses units and categories that have a text', () => {
    for (const { unit, category } of INGREDIENTS) {
      expect(UNITS).toContain(unit);
      expect(CATEGORIES).toContain(category);
    }
    for (const texts of [da, en]) {
      expect(Object.keys(texts.UNIT).sort()).toEqual([...UNITS].sort());
      expect(Object.keys(texts.MAIN).sort()).toEqual([...MAINS].sort());
      expect(Object.keys(texts.CATEGORY).sort()).toEqual([...CATEGORIES].sort());
    }
  });
});
