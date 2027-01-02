import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Injector, afterNextRender, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { RECIPES } from '../../data/recipes';
import { MAINS } from '../../models/meal.model';
import { ChooseService, WAYS } from '../../services/choose.service';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';
import { UndoLine } from '../../undo-line/undo-line';

@Component({
  selector: 'app-pick-screen',
  imports: [NgTemplateOutlet, TranslateModule, UndoLine],
  templateUrl: './pick-screen.html',
  styleUrl: './pick-screen.scss',
})
export class PickScreen {
  readonly plan = inject(PlanService);
  readonly choose = inject(ChooseService);
  readonly language = inject(LanguageService);
  private readonly page = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly ways = WAYS;

  /** Every recipe, by main ingredient and then by name. */
  readonly groups = computed(() => {
    const language = this.language.current();
    return MAINS.map((main) => ({
      main,
      recipes: RECIPES.filter((r) => r.main === main).sort((a, b) =>
        a.name[language].localeCompare(b.name[language], language)
      ),
    }));
  });

  seeList(): void {
    this.choose.forgetChange();
    this.plan.show('list');
  }

  // The button that was pressed disappears in the rest, so the keyboard moves to the title

  startWeek(): void {
    this.choose.startWeek();
    this.focusTitle();
  }

  takeTurn(recipeId: string): void {
    this.choose.toggle(recipeId);
    this.focusTitle();
  }

  startVote(voters: number): void {
    this.choose.startVote(voters);
    this.focusTitle();
  }

  answer(yes: boolean): void {
    this.choose.answer(yes);
    if (!this.choose.vote()) this.focusTitle();
  }

  clearVote(): void {
    this.choose.clearVote();
    this.focusTitle();
  }

  private focusTitle(): void {
    afterNextRender(() => this.page.nativeElement.querySelector('h1')?.focus(), {
      injector: this.injector,
    });
  }
}
