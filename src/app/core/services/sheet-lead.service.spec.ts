import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { routes } from '../../app.routes';
import { SheetLeadService } from './sheet-lead.service';

describe('SheetLeadService', () => {
  let service: SheetLeadService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: LOCALE_ID, useValue: 'en-US' }],
    });
    service = TestBed.inject(SheetLeadService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips fetch when webhook URL is empty', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    service.recordLead(
      {
        name: 'Asha',
        phone: '9876543210',
        requirement: 'Farmer/Bulk',
        sourcePage: '/contact',
        formName: 'contact',
      },
      '',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('posts JSON as text/plain with keepalive and no-cors when configured', () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));

    service.recordLead(
      {
        name: 'Asha',
        phone: '9876543210',
        location: 'Shimla, HP',
        requirement: 'Apple Orchard',
        message: 'Need 50kg bags',
        sourcePage: '/contact',
        formName: 'contact',
      },
      'https://script.google.com/macros/s/test/exec',
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://script.google.com/macros/s/test/exec');
    expect(init?.method).toBe('POST');
    expect(init?.mode).toBe('no-cors');
    expect(init?.keepalive).toBe(true);
    const parsed = JSON.parse(String(init?.body));
    expect(parsed).toMatchObject({
      name: 'Asha',
      phone: '9876543210',
      location: 'Shimla, HP',
      requirement: 'Apple Orchard',
      message: 'Need 50kg bags',
      sourcePage: '/contact',
      formName: 'contact',
      language: 'en',
    });
  });
});
