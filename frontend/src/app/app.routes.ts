import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Hotel Bahía',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'habitaciones',
    title: 'Habitaciones · Hotel Bahía',
    loadComponent: () => import('./pages/catalog/catalog').then((m) => m.Catalog),
  },
  {
    path: 'reservar',
    title: 'Reservar · Hotel Bahía',
    loadComponent: () => import('./pages/reserve/reserve').then((m) => m.Reserve),
  },
  {
    path: 'reservas',
    pathMatch: 'full',
    title: 'Consultar reserva · Hotel Bahía',
    loadComponent: () => import('./pages/reservation-lookup/reservation-lookup').then((m) => m.ReservationLookup),
  },
  {
    path: 'reservas/:code',
    title: 'Tu reserva · Hotel Bahía',
    loadComponent: () => import('./pages/reservation-detail/reservation-detail').then((m) => m.ReservationDetail),
  },
  {
    path: '**',
    title: 'Página no encontrada · Hotel Bahía',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
