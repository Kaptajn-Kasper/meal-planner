import { Component, effect, inject } from '@angular/core';
import { ListScreen } from './screens/list/list-screen';
import { PickScreen } from './screens/pick/pick-screen';
import { PlanService } from './services/plan.service';

@Component({
  selector: 'app-root',
  imports: [PickScreen, ListScreen],
  templateUrl: './app.html',
})
export class App {
  readonly plan = inject(PlanService);

  constructor() {
    // Both screens scroll, so a new one has to start at the top
    effect(() => {
      this.plan.screenState();
      window.scrollTo(0, 0);
    });
  }
}
