import { Component, Input, ViewEncapsulation, inject, signal, DestroyRef } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../core/api.service';
import { Session } from '../core/session';
import { errorMessage } from '../core/http-error';

export abstract class Task {
  protected api = inject(ApiService);
  protected session = inject(Session);
  private destroy = inject(DestroyRef);
  busy = signal(false);
  error = signal('');
  message = signal('');
  run<T>(source: Observable<T>, done: (data: T) => void, message = '') {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    source
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (value) => {
          done(value);
          this.message.set(message);
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
  }
}
@Component({
  selector: 'app-feedback',

  template: ` @if (task.busy()) {
      <p role="status">Procesando…</p>
    }
    @if (task.error()) {
      <p role="alert">{{ task.error() }}</p>
    }
    @if (task.message()) {
      <p role="status" class="etiqueta etiqueta-ok">{{ task.message() }}</p>
    }`,
})
export class Feedback {
  @Input({ required: true }) task!: Task;
}

@Component({
  selector: 'app-workspace',
  styleUrl: './workspace.css',
  encapsulation: ViewEncapsulation.None,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: ` <div class="contenedor consola estancia">
    <aside>
      <small>{{ session.admin() ? 'Administración' : 'Recepción' }}</small>
      <h2>{{ session.user()?.name }}</h2>
      <nav aria-label="Operación del hotel">
        <a routerLink="recepcion" routerLinkActive="actual">Reservas</a>
        <a routerLink="calendario" routerLinkActive="actual">Calendario</a>
        <a routerLink="dotacion" routerLinkActive="actual">Dotación</a>
        <a routerLink="habitaciones" routerLinkActive="actual">Habitaciones</a>
        @if (session.admin()) {
          <a routerLink="tipos" routerLinkActive="actual">Tipos</a
          ><a routerLink="indicadores" routerLinkActive="actual">Indicadores</a>
        }
      </nav>
    </aside>
    <div class="contenido"><router-outlet /></div>
  </div>`,
})
export class Workspace {
  session = inject(Session);
}
