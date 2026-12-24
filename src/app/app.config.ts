import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { provideTransloco } from '@jsverse/transloco';

import { routes } from './app.routes';
import { apiInterceptor } from './core/api.interceptor';
import { texts } from './i18n/languages';
import { TranslatedTitle } from './i18n/title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([apiInterceptor])),
    provideRouter(routes),
    // The texts themselves are in i18n/languages.ts
    provideTransloco({
      config: { availableLangs: Object.keys(texts), defaultLang: 'en', prodMode: !isDevMode() },
    }),
    { provide: TitleStrategy, useClass: TranslatedTitle },
  ],
};
