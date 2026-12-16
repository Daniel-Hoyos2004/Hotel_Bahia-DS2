import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { APP_CONFIG } from './app-config';
import { ApiService } from './api.service';

export type Role = 'ADMIN' | 'RECEPTIONIST' | 'GUEST';
export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}
export interface Login {
  accessToken: string;
  user: User;
}

export function expiresAt(token: string) {
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(exp) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

@Injectable({ providedIn: 'root' })
export class Session {
  private router = inject(Router);
  private api = inject(ApiService);
  private key = 'bahia.session';
  private timer?: ReturnType<typeof setTimeout>;
  token = signal(sessionStorage.getItem(this.key) ?? '');
  user = signal<User | null>(null);
  staff = computed(() => ['ADMIN', 'RECEPTIONIST'].includes(this.user()?.role ?? ''));
  admin = computed(() => this.user()?.role === 'ADMIN');

  async restore() {
    const token = this.token();
    if (!token) return;
    if (expiresAt(token) <= Date.now()) {
      this.clear();
      return;
    }
    try {
      const user = await firstValueFrom(this.api.get<User | null>('/auth/me'));
      if (!user) this.clear();
      else this.start({ accessToken: token, user });
    } catch {
      this.clear();
    }
  }
  start(data: Login) {
    this.clear();
    if (expiresAt(data.accessToken) <= Date.now()) return false;
    this.token.set(data.accessToken);
    this.user.set(data.user);
    sessionStorage.setItem(this.key, data.accessToken);
    this.schedule();
    return true;
  }
  private schedule() {
    const left = expiresAt(this.token()) - Date.now();
    if (left <= 0) this.logout(true);
    else this.timer = setTimeout(() => this.schedule(), Math.min(left, 2147483647));
  }
  private clear() {
    clearTimeout(this.timer);
    this.token.set('');
    this.user.set(null);
    sessionStorage.removeItem(this.key);
  }
  logout(expired = false) {
    this.clear();
    void this.router.navigate(['/ingresar'], {
      queryParams: expired ? { expired: 1, returnUrl: this.router.url } : {},
    });
  }
}

export const roles =
  (...allowed: Role[]): CanActivateFn =>
  (_, state) => {
    const router = inject(Router),
      user = inject(Session).user();
    if (!user)
      return router.createUrlTree(['/ingresar'], { queryParams: { returnUrl: state.url } });
    return !allowed.length || allowed.includes(user.role) || router.parseUrl('/denegado');
  };

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(APP_CONFIG).apiUrl;
  if (
    !req.url.startsWith(base + '/') ||
    [base + '/auth/login', base + '/auth/register'].includes(req.url)
  )
    return next(req);
  const session = inject(Session),
    token = session.token();
  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError((err) => {
      if (err.status === 401 && session.token() === token) session.logout(true);
      return throwError(() => err);
    }),
  );
};
