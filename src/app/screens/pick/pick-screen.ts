import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { RECIPES } from '../../data/recipes';
import { focusAfterChange } from '../../focus';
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
  private readonly focus = focusAfterChange();
  readonly ways = WAYS;

  /** Translation keys of the title and the line under it, and what to fill in. */
  readonly heading = computed(() => {
    const total = this.choose.voters();
    const vote = this.choose.vote();
    const keys = (title: string, tagline: string) => ({ title, tagline, titleValues: {}, taglineValues: {} });
    if (this.choose.way() === 'turns') return keys('TURNS.TITLE', 'TURNS.TAGLINE');
    if (this.choose.way() === 'list') return keys('PICK.TITLE', 'PICK.TAGLINE');
    if (total === 0) return keys('VOTE.TITLE', 'VOTE.TAGLINE');
    if (!vote) return keys('VOTE.RESULT', 'VOTE.RESULT_TAGLINE');
    const next = this.choose.handover();
    if (next) {
      return {
        title: 'VOTE.HANDOVER',
        titleValues: { n: next },
        tagline: 'VOTE.DONE',
        taglineValues: { n: next - 1 },
      };
    }
    return {
      title: 'VOTE.PERSON',
      titleValues: { n: vote.voter, total },
      tagline: 'VOTE.QUESTION',
      taglineValues: { n: vote.number, total: this.choose.ballotSize() },
    };
  });

  /** Whether narrow windows show the chosen meals: not where the ticks do, nor while people vote. */
  readonly weekOnPage = computed(() => {
    if (this.plan.chosen().length === 0) return false;
    const way = this.choose.way();
    return way === 'turns' || (way === 'vote' && this.choose.voters() > 0 && !this.choose.vote());
  });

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

  // The button that was pressed disappears in the rest, so the keyboard moves to what comes next

  startWeek(): void {
    this.choose.startWeek();
    this.focus('title');
  }

  takeTurn(recipeId: string): void {
    this.choose.toggle(recipeId);
    this.focus('title');
  }

  remove(recipeId: string, index: number): void {
    this.choose.toggle(recipeId);
    this.focus({ remove: index });
  }

  startVote(voters: number): void {
    this.choose.startVote(voters);
    this.focus('title');
  }

  answer(yes: boolean): void {
    this.choose.answer(yes);
    if (!this.choose.vote() || this.choose.handover()) this.focus('title');
  }

  takeOver(): void {
    this.choose.takeOver();
    this.focus('title');
  }

  clearVote(): void {
    this.choose.clearVote();
    this.focus('title');
  }
}
