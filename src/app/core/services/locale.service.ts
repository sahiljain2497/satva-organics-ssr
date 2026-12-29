import { isPlatformBrowser } from '@angular/common';
import { Injectable, LOCALE_ID, PLATFORM_ID, inject } from '@angular/core';
import { Router } from '@angular/router';

import { buildAlternateUrls, stripLocalePrefix, toLocalePath } from '../utils/locale-url';

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly localeId = inject(LOCALE_ID);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);

  get isHindi(): boolean {
    return this.localeId === 'hi';
  }

  /** Prefix a path for the current locale (used in app.html nav/footer `[href]` links). */
  localPath(path: string): string {
    return toLocalePath(path, this.isHindi);
  }

  /** Build hreflang alternate URLs for the current route. */
  buildAlternateUrls(origin: string): { en: string; hi: string } {
    const route = this.router.url.split('?')[0] ?? '/';
    return buildAlternateUrls(origin, route);
  }

  switchLocale(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const route = stripLocalePrefix(this.router.url.split('?')[0] ?? '/');
    window.location.href = toLocalePath(route, !this.isHindi);
  }

  getHtmlLang(): 'en' | 'hi' {
    return this.isHindi ? 'hi' : 'en';
  }
}
