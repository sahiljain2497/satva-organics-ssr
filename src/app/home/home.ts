import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { controlShowsError } from '../shared/utils/form-validation';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { SITE_URL } from '../core/constants/seo.constants';
import { LocaleService } from '../core/services/locale.service';
import { SeoService } from '../core/services/seo.service';
import { localBusinessSchema } from '../core/services/seo-schema';
import { SheetLeadService } from '../core/services/sheet-lead.service';
import { WhatsAppService } from '../core/services/whatsapp.service';
import { ScrollRevealDirective } from '../shared/directives/scroll-reveal.directive';

@Component({
  selector: 'app-home',
  imports: [ReactiveFormsModule, ScrollRevealDirective, NgOptimizedImage],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly seo = inject(SeoService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly sheetLead = inject(SheetLeadService);
  private readonly whatsApp = inject(WhatsAppService);
  readonly locale = inject(LocaleService);

  protected readonly isVideoMuted = signal(true);
  protected readonly partnerSubmitAttempted = signal(false);

  protected readonly partnerForm = this.formBuilder.nonNullable.group({
    userType: ['Farmer / Bulk', Validators.required],
    name: ['', Validators.required],
    phone: ['', Validators.required],
    location: [''],
    message: [''],
  });

  constructor() {
    const isHi = this.locale.isHindi;
    this.seo.setPageSeo({
      title: isHi
        ? 'सत्वा ऑर्गेनिक्स – सेब बागान, पॉलीहाउस और डीलरों के लिए शुद्ध वर्मीकम्पोस्ट'
        : 'Satva Organics - Premium Vermicompost for Orchards, Polyhouses & Dealers',
      description: isHi
        ? 'सत्वा ऑर्गेनिक्स सेब बागानों, पॉलीहाउस सब्जियों, नर्सरी, थोक खरीदारों और कृषि डीलरों के लिए बायो-एक्टिव वर्मीकम्पोस्ट आपूर्ति करता है। फसल मार्गदर्शन या थोक कोटेशन के लिए संपर्क करें।'
        : 'Satva Organics supplies premium vermicompost for apple orchards, polyhouse vegetables, nurseries, bulk buyers, and agri-input dealers. Request crop-wise guidance or a bulk quote.',
      canonicalUrl: `${SITE_URL}/`,
    });
    this.seo.injectJsonLd(localBusinessSchema());
  }

  protected toggleVideoMute(): void {
    this.isVideoMuted.update((muted) => !muted);
  }

  protected partnerFieldError(field: 'name' | 'phone'): boolean {
    return controlShowsError(this.partnerForm, field, this.partnerSubmitAttempted());
  }

  protected onPartnerSubmit(): void {
    this.partnerSubmitAttempted.set(true);
    if (this.partnerForm.invalid) {
      this.partnerForm.markAllAsTouched();
      return;
    }

    const raw = this.partnerForm.getRawValue();
    this.sheetLead.recordLead({
      name: raw.name,
      phone: raw.phone,
      location: raw.location,
      requirement: raw.userType,
      message: raw.message,
      sourcePage: '/',
      formName: 'homepage-partner',
    });

    const message = this.whatsApp.buildPartnerMessage({
      ...raw,
      source: 'Homepage partner form',
    });
    this.whatsApp.openChat(message);
  }
}
