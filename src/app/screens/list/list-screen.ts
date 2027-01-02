import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ShoppingItem } from '../../models/meal.model';
import { ChooseService } from '../../services/choose.service';
import { ClipboardService } from '../../services/clipboard.service';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';
import { UndoLine } from '../../undo-line/undo-line';

@Component({
  selector: 'app-list-screen',
  imports: [TranslateModule, UndoLine],
  templateUrl: './list-screen.html',
  styleUrl: './list-screen.scss',
})
export class ListScreen {
  readonly plan = inject(PlanService);
  readonly choose = inject(ChooseService);
  readonly language = inject(LanguageService);
  private readonly translate = inject(TranslateService);
  private readonly clipboard = inject(ClipboardService);
  private readonly page = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Translation key of the message about the last copy, if there is one to show. */
  readonly copyMessage = signal('');

  private readonly numbers = computed(
    () => new Intl.NumberFormat(this.language.current(), { maximumFractionDigits: 2 })
  );

  amount({ amount, ingredient }: ShoppingItem): string {
    const form = amount > 1 ? 'MANY' : 'ONE';
    const unit = this.translate.instant(`UNIT.${ingredient.unit}.${form}`);
    return `${this.numbers().format(amount)} ${unit}`;
  }

  factor(factor: number): string {
    return this.numbers().format(factor);
  }

  changeFactor(recipeId: string): void {
    this.choose.forgetChange();
    this.plan.cycleFactor(recipeId);
    this.copyMessage.set(''); // What was copied is out of date
  }

  remove(recipeId: string, index: number): void {
    this.choose.toggle(recipeId);
    this.copyMessage.set('');
    // The pressed button is gone: move on to the next one. Without any, the other screen opens.
    afterNextRender(
      () => {
        const buttons = this.page.nativeElement.querySelectorAll<HTMLElement>('.remove');
        buttons[Math.min(index, buttons.length - 1)]?.focus();
      },
      { injector: this.injector }
    );
  }

  back(): void {
    this.choose.forgetChange();
    this.plan.show('pick');
  }

  async copy(): Promise<void> {
    this.choose.forgetChange();
    const copied = await this.clipboard.copyLines(this.lines());
    this.copyMessage.set(copied ? 'LIST.COPIED' : 'LIST.COPY_FAILED');
  }

  /**
   * Each line becomes an item in Apple Reminders, the headings too; it makes addresses tappable. Capitals set those
   * apart, as Reminders drops the indentation when pasting.
   */
  private lines(): string[] {
    const language = this.language.current();
    const heading = (key: string) => this.translate.instant(key).toLocaleUpperCase(language);
    return [
      heading('LIST.RECIPES'),
      ...this.plan.chosen().map(({ recipe }) => [recipe.name[language], recipe.url].filter(Boolean).join(' ')),
      ...this.plan
        .sections()
        .flatMap(({ category, items }) => [
          heading(`CATEGORY.${category}`),
          ...items.map((i) => `${i.ingredient.name[language]}: ${this.amount(i)}`),
        ]),
    ];
  }
}
