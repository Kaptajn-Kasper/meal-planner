import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from './storage.service';

const LANGUAGE_KEY = 'meal-planner-language';

export type Language = 'da' | 'en';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly storage = inject(StorageService);

  readonly current = signal<Language>(this.load());

  constructor() {
    this.translate.setFallbackLang('da');
    this.apply(this.current());
  }

  toggle(): void {
    const next = this.current() === 'da' ? 'en' : 'da';
    this.current.set(next);
    this.apply(next);
    this.storage.write(LANGUAGE_KEY, next);
  }

  /** Such as “lørdag 2. januar”. */
  day(time: number): string {
    const locale = this.current() === 'da' ? 'da' : 'en-GB';
    const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(time);
    return `${part({ weekday: 'long' })} ${part({ day: 'numeric', month: 'long' })}`;
  }

  private apply(language: Language): void {
    this.translate.use(language).subscribe(() => (document.title = this.translate.instant('APP_NAME')));
    document.documentElement.lang = language;
  }

  private load(): Language {
    return this.storage.read(LANGUAGE_KEY) === 'en' ? 'en' : 'da';
  }
}
