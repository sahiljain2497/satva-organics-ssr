import { Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../core/services/locale.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.html',
  styleUrl: './not-found.css',
})
export class NotFound {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  readonly locale = inject(LocaleService);

  constructor() {
    const isHi = this.locale.isHindi;
    this.title.setTitle(
      isHi ? 'पेज नहीं मिला (404) – सत्वा ऑर्गेनिक्स' : 'Page Not Found (404) – Satva Organics',
    );
    this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
  }
}
