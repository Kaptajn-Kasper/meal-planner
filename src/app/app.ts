import { Component, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { backButton } from './back-button';
import { ListScreen } from './screens/list/list-screen';
import { PickScreen } from './screens/pick/pick-screen';
import { ChooseService } from './services/choose.service';
import { PlanService } from './services/plan.service';

@Component({
  selector: 'app-root',
  imports: [PickScreen, ListScreen],
  templateUrl: './app.html',
})
export class App {
  readonly plan = inject(PlanService);

  constructor() {
    const choose = inject(ChooseService);
    backButton(() => this.plan.screenState() === 'list', () => choose.leaveList());
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let shown = this.plan.screenState();
    // A new screen starts at the top, for the keyboard too
    afterRenderEffect(() => {
      const screen = this.plan.screenState();
      if (screen === shown) return;
      shown = screen;
      window.scrollTo(0, 0);
      page.querySelector('h1')?.focus();
    });
  }
}
