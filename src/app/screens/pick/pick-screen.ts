import { Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { RECIPES } from '../../data/recipes';
import { LanguageService } from '../../services/language.service';
import { PlanService } from '../../services/plan.service';

@Component({
  selector: 'app-pick-screen',
  imports: [TranslateModule],
  templateUrl: './pick-screen.html',
  styleUrl: './pick-screen.scss',
})
export class PickScreen {
  readonly plan = inject(PlanService);
  readonly language = inject(LanguageService);

  readonly recipes = computed(() => {
    const language = this.language.current();
    return RECIPES.map((r) => ({ id: r.id, name: r.name[language], source: r.source })).sort(
      (a, b) => a.name.localeCompare(b.name, language)
    );
  });
}
