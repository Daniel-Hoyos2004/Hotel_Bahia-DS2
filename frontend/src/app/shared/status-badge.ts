import { Component, computed, input } from '@angular/core';
import { ReservationStatus } from '../core/models';
import { RESERVATION_STATUS_CLASS, RESERVATION_STATUS_LABEL } from '../core/reservation-status';

@Component({
  selector: 'app-status-badge',
  template: `<span class="etiqueta" [class]="'etiqueta ' + css()">{{ label() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<ReservationStatus>();
  protected readonly label = computed(() => RESERVATION_STATUS_LABEL[this.status()]);
  protected readonly css = computed(() => RESERVATION_STATUS_CLASS[this.status()]);
}
