import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { WHATSAPP_BASE_URL } from '../core/constants/whatsapp.constants';
import { SITE_URL } from '../core/constants/seo.constants';
import { LocaleService } from '../core/services/locale.service';
import { SeoService } from '../core/services/seo.service';
import { localBusinessSchema } from '../core/services/seo-schema';
import { SheetLeadService } from '../core/services/sheet-lead.service';
import { WhatsAppService } from '../core/services/whatsapp.service';
import { ScrollRevealDirective } from '../shared/directives/scroll-reveal.directive';
import { controlShowsError } from '../shared/utils/form-validation';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, ScrollRevealDirective, RouterLink],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  private readonly seo = inject(SeoService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly sheetLead = inject(SheetLeadService);
  private readonly whatsApp = inject(WhatsAppService);

  private readonly locale = inject(LocaleService);
  protected readonly whatsappUrl = WHATSAPP_BASE_URL;

  protected readonly submitAttempted = signal(false);

  protected readonly contactForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    phone: ['', Validators.required],
    location: ['', Validators.required],
    requirement: ['Farmer/Bulk', Validators.required],
    message: [''],
  });

  protected fieldError(field: 'name' | 'phone' | 'location'): boolean {
    return controlShowsError(this.contactForm, field, this.submitAttempted());
  }

  constructor() {
    const isHi = this.locale.isHindi;
    this.seo.setPageSeo({
      title: isHi
        ? 'सत्वा ऑर्गेनिक्स से संपर्क करें – थोक वर्मीकम्पोस्ट और डीलर पूछताछ'
        : 'Contact Satva Organics - Bulk Vermicompost & Dealer Enquiries',
      description: isHi
        ? 'थोक वर्मीकम्पोस्ट, फसल-वार खुराक मार्गदर्शन, 50 किग्रा बैग, नर्सरी सप्लाई और डीलरशिप के लिए सत्वा ऑर्गेनिक्स (मोहाली) से संपर्क करें। कॉल करें: +91 93400 00099।'
        : 'Contact Satva Organics for bulk vermicompost, crop-wise dosage guidance, 50 kg bags, nursery supply, and dealer or distributor enquiries. Call +91 93400 00099.',
      canonicalUrl: `${SITE_URL}/contact`,
    });
    this.seo.injectJsonLd(localBusinessSchema());
  }

  protected onContactSubmit(): void {
    this.submitAttempted.set(true);
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    const raw = this.contactForm.getRawValue();
    this.sheetLead.recordLead({
      name: raw.name,
      phone: raw.phone,
      location: raw.location,
      requirement: raw.requirement,
      message: raw.message,
      sourcePage: '/contact',
      formName: 'contact',
    });

    const message = this.whatsApp.buildContactMessage({
      ...raw,
      source: 'Contact page',
    });
    this.whatsApp.openChat(message);
  }
}
