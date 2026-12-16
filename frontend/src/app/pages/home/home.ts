import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly highlights = [
    { title: 'Frente a la bahía', text: 'Habitaciones con vista al mar y brisa durante todo el día.' },
    { title: 'Reserva sin llamadas', text: 'Consulta disponibilidad y reserva en minutos, con tu código de confirmación.' },
    { title: 'Cancelación clara', text: 'Cancelación gratuita hasta 48 horas antes de las 15:00 del día de entrada.' },
  ];
}
