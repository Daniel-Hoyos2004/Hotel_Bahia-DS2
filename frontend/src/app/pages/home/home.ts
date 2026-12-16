import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { todayIso, validateStay } from '../../core/dates';
import { paramsFromFilters } from '../catalog/catalog-params';

@Component({
  selector: 'app-home',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly router = inject(Router);

  protected readonly today = todayIso();
  protected readonly formError = signal('');
  protected readonly form = new FormGroup({
    checkIn: new FormControl('', { nonNullable: true }),
    checkOut: new FormControl('', { nonNullable: true }),
    guests: new FormControl<number | null>(2),
  });

  protected readonly highlights = [
    { title: 'Frente a la bahía', text: 'Habitaciones con vista al mar y brisa durante todo el día.' },
    { title: 'Reserva sin llamadas', text: 'Consulta disponibilidad y reserva en minutos, con tu código de confirmación.' },
    { title: 'Cancelación clara', text: 'Cancelación gratuita hasta 48 horas antes de las 15:00 del día de entrada.' },
  ];

  protected search(): void {
    const { checkIn, checkOut, guests } = this.form.getRawValue();
    if (!checkIn || !checkOut) {
      this.formError.set('Indica la fecha de entrada y la de salida para ver disponibilidad.');
      return;
    }
    const error = validateStay(checkIn, checkOut);
    if (error) {
      this.formError.set(error);
      return;
    }
    this.formError.set('');
    void this.router.navigate(['/habitaciones'], { queryParams: paramsFromFilters({ checkIn, checkOut, guests }) });
  }
}
