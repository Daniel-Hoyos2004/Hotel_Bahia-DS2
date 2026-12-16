import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  Router,
  provideRouter,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { vi } from 'vitest';
import { Session, expiresAt, jwtInterceptor, roles, User } from './session';
import { APP_CONFIG } from './app-config';

describe('Sesión', () => {
  const user: User = { id: 1, name: 'Ana', email: 'ana@example.test', role: 'GUEST' };
  const accessToken =
    'test.' + btoa(JSON.stringify({ exp: Math.ceil(Date.now() / 1000) + 3600 })) + '.test';
  let session: Session, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiUrl: '/api' } },
      ],
    });
    session = TestBed.inject(Session);
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => {
    session.logout();
    http.verify();
  });
  it('descarta JWT caducado o ilegible', () => {
    expect(expiresAt('roto')).toBe(0);
    expect(session.start({ user, accessToken: 'x.' + btoa('{"exp":1}') + '.x' })).toBe(false);
  });
  it('rehidrata el perfil desde me con JWT', async () => {
    session.token.set(accessToken);
    const pending = session.restore();
    const req = http.expectOne('/api/auth/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer ' + accessToken);
    req.flush(user);
    await pending;
    expect(session.user()).toEqual(user);
  });
  it('no envía credenciales a terceros ni al login', () => {
    session.start({ user, accessToken });
    for (const url of ['https://example.test/', '/api/auth/login']) {
      TestBed.inject(HttpClient).get(url).subscribe();
      const req = http.expectOne(url);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    }
  });
  it('limpia la sesión al recibir 401', () => {
    session.start({ user, accessToken });
    TestBed.inject(HttpClient)
      .get('/api/rooms')
      .subscribe({ error: () => undefined });
    http.expectOne('/api/rooms').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(session.user()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalled();
  });
  it('deniega el panel al huésped y permite al administrador', () => {
    const check = () =>
      TestBed.runInInjectionContext(() =>
        roles('ADMIN')({} as ActivatedRouteSnapshot, { url: '/personal' } as RouterStateSnapshot),
      );
    expect(String(check())).toContain('ingresar');
    session.start({ user, accessToken });
    expect(String(check())).toBe('/denegado');
    session.start({ user: { ...user, role: 'ADMIN' }, accessToken });
    expect(check()).toBe(true);
  });
});
