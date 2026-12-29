import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

import { SHEET_WEBHOOK_URL } from '../constants/sheet-lead.constants';
import { LocaleService } from './locale.service';

export interface SheetLeadPayload {
  name: string;
  phone: string;
  location?: string;
  requirement: string;
  message?: string;
  sourcePage: string;
  formName: string;
}

@Injectable({ providedIn: 'root' })
export class SheetLeadService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly locale = inject(LocaleService);

  /**
   * Sends a lead record to the configured Google Sheet webhook in the background
   * using keepalive so opening WhatsApp immediately is never blocked.
   */
  recordLead(payload: SheetLeadPayload, webhookUrl = SHEET_WEBHOOK_URL): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const language = this.locale.isHindi ? 'hi' : 'en';
    this.trackLeadEvent(payload.sourcePage, payload.formName, language);

    const url = webhookUrl.trim();
    if (!url) {
      return;
    }

    const body = JSON.stringify({
      submittedAt: new Date().toISOString(),
      name: payload.name,
      phone: payload.phone,
      location: payload.location ?? '',
      requirement: payload.requirement,
      message: payload.message ?? '',
      sourcePage: payload.sourcePage,
      formName: payload.formName,
      language,
    });

    try {
      void fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body,
      }).catch(() => undefined);
    } catch {
      // Never block the WhatsApp follow-up if the Sheet request fails.
    }
  }

  private trackLeadEvent(sourcePage: string, formName: string, language: 'en' | 'hi'): void {
    const w = globalThis as typeof globalThis & {
      gtag?: (...args: unknown[]) => void;
    };
    w.gtag?.('event', 'generate_lead', {
      source_page: sourcePage,
      form_name: formName,
      language,
    });
  }
}
