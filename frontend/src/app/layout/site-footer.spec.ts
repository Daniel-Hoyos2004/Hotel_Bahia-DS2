import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../core/app-config';
import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiUrl: '/api', version: '0.1.0', commit: 'a1b2c3d' } },
      ],
    });
  });

  it('muestra la versión del frontend y la del backend', () => {
    const fixture = TestBed.createComponent(SiteFooter);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/version').flush({ version: '1.2.3', commit: 'f00dbee' });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('v0.1.0');
    expect(text).toContain('a1b2c3d');
    expect(text).toContain('v1.2.3');
    expect(text).toContain('f00dbee');
  });

  it('indica que el backend no está disponible si falla /version', () => {
    const fixture = TestBed.createComponent(SiteFooter);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/version').flush('x', { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No disponible');
  });
});
