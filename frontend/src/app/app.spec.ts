import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('muestra encabezado, contenido principal y pie de página', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-site-header')).toBeTruthy();
    expect(el.querySelector('main#contenido')).toBeTruthy();
    expect(el.querySelector('app-site-footer')).toBeTruthy();
    TestBed.inject(HttpTestingController).match(() => true);
  });
});
