import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { App } from './app';
import { RECIPES } from './data/recipes';
import { ChooseService } from './services/choose.service';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = () => {}; // jsdom has none
    TestBed.configureTestingModule({ imports: [App], providers: [provideTranslateService()] });
  });

  it('starts with every recipe to pick from and none chosen', () => {
    TestBed.inject(ChooseService).show('list');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelectorAll('.recipe').length).toBe(RECIPES.length);
    expect(page.querySelectorAll('.recipe[aria-pressed="true"]').length).toBe(0);
  });
});
