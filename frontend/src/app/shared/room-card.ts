import { Component, computed, input } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { imageUrl } from '../core/assets';
import { RoomType } from '../core/models';
import { CopPipe } from '../core/pipes/cop.pipe';

const MAX_AMENITIES = 4;

@Component({
  selector: 'app-room-card',
  imports: [CopPipe, RouterLink],
  templateUrl: './room-card.html',
  styleUrl: './room-card.css',
})
export class RoomCard {
  readonly room = input.required<RoomType>();
  /** Fechas y huéspedes de la búsqueda actual, para continuar en la reserva. */
  readonly stayQuery = input<Params>({});

  protected readonly reserveQuery = computed(() => ({ ...this.stayQuery(), roomTypeId: this.room().id }));

  protected readonly image = computed(() => imageUrl(this.room().images[0]));
  protected readonly shownAmenities = computed(() => this.room().amenities.slice(0, MAX_AMENITIES));
  protected readonly extraAmenities = computed(() => Math.max(0, this.room().amenities.length - MAX_AMENITIES));
  protected readonly soldOut = computed(() => this.room().stay !== null && this.room().stay!.availableRooms === 0);
}
