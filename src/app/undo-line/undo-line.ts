import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ChooseService } from '../services/choose.service';
import { LanguageService } from '../services/language.service';

/** Says what just changed, with a button to undo it. Takes no room when there is nothing to say. */
@Component({
  selector: 'app-undo-line',
  imports: [TranslateModule],
  templateUrl: './undo-line.html',
  styleUrl: './undo-line.scss',
  host: { '[class.shown]': 'choose.lastChange()' },
})
export class UndoLine {
  readonly choose = inject(ChooseService);
  readonly language = inject(LanguageService);
  private readonly message = viewChild.required<ElementRef<HTMLElement>>('message');

  /** Screen readers only announce text that arrives after the line itself. */
  readonly ready = signal(false);

  constructor() {
    afterNextRender(() => this.ready.set(true));
  }

  undo(): void {
    // The button is about to disappear, so keep the keyboard here
    this.message().nativeElement.focus();
    this.choose.undo();
  }
}
