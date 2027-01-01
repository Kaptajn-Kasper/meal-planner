import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { RECIPES } from '../../data/recipes';
import { MAINS } from '../../models/meal.model';
import { ChooseService, WAYS } from '../../services/choose.service';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';

@Component({
  selector: 'app-pick-screen',
  imports: [NgTemplateOutlet, TranslateModule],
  templateUrl: './pick-screen.html',
  styleUrl: './pick-screen.scss',
})
export class PickScreen {
  readonly plan = inject(PlanService);
  readonly choose = inject(ChooseService);
  readonly language = inject(LanguageService);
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
}
