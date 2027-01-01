import { Component, computed, inject, signal } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ShoppingItem } from '../../models/meal.model';
import { ClipboardService } from '../../services/clipboard.service';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';

@Component({
  selector: 'app-list-screen',
  imports: [TranslateModule],
  templateUrl: './list-screen.html',
  styleUrl: './list-screen.scss',
})
export class ListScreen {
  readonly plan = inject(PlanService);
  readonly language = inject(LanguageService);
  private readonly translate = inject(TranslateService);
  private readonly clipboard = inject(ClipboardService);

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
    this.plan.cycleFactor(recipeId);
    this.copyMessage.set(''); // What was copied is out of date
  }

  async copy(): Promise<void> {
    const copied = await this.clipboard.copyLines(this.lines());
    this.copyMessage.set(copied ? 'LIST.COPIED' : 'LIST.COPY_FAILED');
  }

  /**
   * Each line becomes an item in Apple Reminders, the category names too. Capitals set those
   * apart, as Reminders drops the indentation when pasting.
   */
  private lines(): string[] {
    return this.plan
      .sections()
      .flatMap(({ category, items }) => [
        this.translate.instant(`CATEGORY.${category}`).toLocaleUpperCase(this.language.current()),
        ...items.map((i) => `${i.ingredient.name[this.language.current()]}: ${this.amount(i)}`),
      ]);
  }
}
