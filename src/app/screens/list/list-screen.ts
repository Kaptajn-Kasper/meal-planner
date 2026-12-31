import { Component, computed, inject, signal } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ShoppingItem } from '../../models/meal.model';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';
import { ShareService } from '../../services/share.service';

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
  private readonly shareService = inject(ShareService);

  /** Translation key of the message about the last share, if there is one to show. */
  readonly shareMessage = signal('');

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

  async share(): Promise<void> {
    const result = await this.shareService.share(this.asText());
    this.shareMessage.set(
      result === 'copied' ? 'LIST.COPIED' : result === 'failed' ? 'LIST.COPY_FAILED' : ''
    );
  }

  /** What is left to buy, as plain text for a message or a notes app. */
  private asText(): string {
    return this.plan
      .sections()
      .map(({ category, items }) => ({ category, items: items.filter((i) => !this.plan.isBought(i)) }))
      .filter(({ items }) => items.length > 0)
      .map(({ category, items }) =>
        [
          this.translate.instant(`CATEGORY.${category}`),
          ...items.map((i) => `- ${i.ingredient.name[this.language.current()]}: ${this.amount(i)}`),
        ].join('\n')
      )
      .join('\n\n');
  }
}
