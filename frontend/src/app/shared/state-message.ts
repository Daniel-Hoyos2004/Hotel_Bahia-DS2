import { Component, input } from '@angular/core';

/** Estados de pantalla reutilizables: cargando, error y vacío. El contenido proyectado son las acciones. */
@Component({
  selector: 'app-state-message',
  template: `
    <div class="estado" [class]="'estado estado-' + kind()" [attr.role]="kind() === 'error' ? 'alert' : 'status'">
      @if (kind() === 'loading') {
        <span class="giro" aria-hidden="true"></span>
      }
      <p class="estado-titulo">{{ title() }}</p>
      @if (text()) {
        <p class="estado-texto">{{ text() }}</p>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './state-message.css',
})
export class StateMessage {
  readonly kind = input.required<'loading' | 'error' | 'empty'>();
  readonly title = input.required<string>();
  readonly text = input<string>('');
}
