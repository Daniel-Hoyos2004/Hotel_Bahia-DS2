import { Session } from '../core/session';
import { inject } from '@angular/core';
import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  path: string;
}

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
})
export class SiteHeader {
  session = inject(Session);
  protected readonly menuOpen = signal(false);

  /** Los enlaces de otras secciones se agregan en sus propios bloques. */
  protected readonly items: NavItem[] = [
    { label: 'Inicio', path: '/' },
    { label: 'Habitaciones', path: '/habitaciones' },
    { label: 'Consultar reserva', path: '/reservas' },
  ];

  protected toggle(): void {
    this.menuOpen.update((open) => !open);
  }

  protected close(): void {
    this.menuOpen.set(false);
  }
}
