import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-reservation-lookup',
  imports: [ReactiveFormsModule],
  template: `
    <section class="contenedor buscar">
      <h1>Consultar reserva</h1>
      <p>Escribe el código que recibiste al reservar, por ejemplo HB-3F9A1C07D2.</p>
      <form (submit)="$event.preventDefault(); go()">
        <div class="campo">
          <label for="codigo">Código de reserva</label>
          <input id="codigo" type="text" autocomplete="off" [formControl]="code" />
          @if (error()) {
            <span class="error-campo" role="alert">{{ error() }}</span>
          }
        </div>
        <button class="btn" type="submit">Buscar reserva</button>
      </form>
    </section>
  `,
  styles: `
    .buscar { max-width: 520px; padding: 3rem 0; }
    form { display: grid; gap: 1rem; }
    input { text-transform: uppercase; }
  `,
})
export class ReservationLookup {
  private readonly router = inject(Router);
  protected readonly code = new FormControl('', { nonNullable: true });
  protected readonly error = signal('');

  protected go(): void {
    const value = this.code.value.trim().toUpperCase();
    if (!value) {
      this.error.set('Escribe el código de tu reserva.');
      return;
    }
    this.error.set('');
    void this.router.navigate(['/reservas', value]);
  }
}
