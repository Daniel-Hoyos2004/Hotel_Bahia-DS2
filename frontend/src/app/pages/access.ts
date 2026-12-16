import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../core/api.service';
import { Login, Session } from '../core/session';
import { errorMessage } from '../core/http-error';

@Component({
  selector: 'app-access',
  imports: [FormsModule, RouterLink],
  template: ` <section class="contenedor estancia">
    <form class="panel acceso" #form="ngForm" (ngSubmit)="form.valid && submit()">
      <span class="etiqueta">Hotel Bahía · Huéspedes y personal</span>
      <h1>{{ register ? 'Crear cuenta' : 'Iniciar sesión' }}</h1>
      @if (expired) {
        <p role="status">Tu sesión expiró. Vuelve a ingresar.</p>
      }
      @if (register) {
        <label class="campo"
          >Nombre completo<input
            name="name"
            autocomplete="name"
            [(ngModel)]="name"
            required
            maxlength="120"
        /></label>
      }
      <label class="campo"
        >Correo electrónico<input
          type="email"
          name="email"
          email
          required
          maxlength="160"
          autocomplete="email"
          [(ngModel)]="email"
      /></label>
      <label class="campo"
        >Contraseña (mínimo 8 caracteres)<input
          type="password"
          name="password"
          required
          minlength="8"
          maxlength="128"
          [autocomplete]="register ? 'new-password' : 'current-password'"
          [(ngModel)]="password"
      /></label>
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
      <button class="btn" [disabled]="form.invalid || busy() || (register && !name.trim())">
        {{ busy() ? 'Un momento…' : register ? 'Registrarme' : 'Ingresar' }}
      </button>
      <a
        [routerLink]="register ? '/ingresar' : '/registro'"
        [queryParams]="{ returnUrl: target }"
        >{{ register ? 'Ya tengo cuenta' : 'Crear una cuenta de huésped' }}</a
      >
    </form>
  </section>`,
})
export class Access {
  private route = inject(ActivatedRoute).snapshot;
  private router = inject(Router);
  private session = inject(Session);
  private api = inject(ApiService);
  register = this.route.routeConfig?.path === 'registro';
  expired = this.route.queryParamMap.has('expired');
  target = this.route.queryParamMap.get('returnUrl');
  email = '';
  password = '';
  name = '';
  busy = signal(false);
  error = signal('');
  submit() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const credentials = { email: this.email.trim(), password: this.password };
    this.api
      .post<Login>(
        this.register ? '/auth/register' : '/auth/login',
        this.register ? { ...credentials, name: this.name.trim() } : credentials,
      )
      .subscribe({
        next: (data) => {
          this.busy.set(false);
          if (!this.session.start(data)) {
            this.error.set('No se recibió una sesión válida.');
            return;
          }
          const fallback = this.session.staff() ? '/reservas' : '/mis-reservas';
          void this.router.navigateByUrl(
            this.target?.startsWith('/') && !this.target.startsWith('//') ? this.target : fallback,
          );
        },
        error: (e: HttpErrorResponse) => {
          this.busy.set(false);
          this.error.set(e.status === 401 ? 'Correo o contraseña incorrectos.' : errorMessage(e));
        },
      });
  }
}
@Component({
  selector: 'app-denied',
  imports: [RouterLink],
  template: `<section class="contenedor estancia">
    <h1>Acceso denegado</h1>
    <p>Tu rol no permite abrir esta página.</p>
    <a routerLink="/">Volver al inicio</a>
  </section>`,
})
export class Denied {}
