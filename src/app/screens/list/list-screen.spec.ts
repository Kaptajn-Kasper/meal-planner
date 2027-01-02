import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import da from '../../../assets/i18n/da.json';
import { RECIPES } from '../../data/recipes';
import { PlanService } from '../../services/plan.service';
import { ListScreen } from './list-screen';

describe('ListScreen', () => {
  const lasagne = RECIPES.find((r) => r.id === 'lasagne')!;
  const original = lasagne.servings;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ListScreen], providers: [provideTranslateService()] });
    TestBed.inject(TranslateService).setTranslation('da', da);
    TestBed.inject(PlanService).toggleRecipe('lasagne');
  });

  afterEach(() => (lasagne.servings = original));

  /** What the button says at each size, and its name for screen readers. */
  const sizes = () => {
    const fixture = TestBed.createComponent(ListScreen);
    return [1, 2, 3].map(() => {
      fixture.detectChanges();
      const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.factor')!;
      const texts = [button.textContent.trim(), button.getAttribute('aria-label')];
      button.click();
      return texts;
    });
  };

  it('says how many people a meal feeds', () => {
    lasagne.servings = 4;
    expect(sizes()).toEqual([
      ['4 pers.', 'Lasagne: 4 pers. Tryk for at ændre'],
      ['8 pers.', 'Lasagne: 8 pers. Tryk for at ændre'],
      ['2 pers.', 'Lasagne: 2 pers. Tryk for at ændre'],
    ]);
  });

  it('says how many times the recipe is made when the number of people is unknown', () => {
    delete lasagne.servings;
    expect(sizes()).toEqual([
      ['×1', 'Lasagne: 1 gange opskriften. Tryk for at ændre'],
      ['×2', 'Lasagne: 2 gange opskriften. Tryk for at ændre'],
      ['×0,5', 'Lasagne: 0,5 gange opskriften. Tryk for at ændre'],
    ]);
  });
});
