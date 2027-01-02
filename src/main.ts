import { bootstrapApplication } from '@angular/platform-browser';
import { color } from '@kaptajn-kasper/brand';
import { appConfig } from './app/app.config';
import { App } from './app/app';

document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = color.dark.page;

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
