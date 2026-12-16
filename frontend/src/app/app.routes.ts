import { roles } from './core/session';
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'personal',
    canActivate: [roles('RECEPTIONIST', 'ADMIN')],
    loadComponent: () => import('./staff/workspace').then((m) => m.Workspace),
    children: [
      {
        path: 'habitaciones',
        title: 'Inventario · Hotel Bahía',
        loadComponent: () => import('./staff/inventory').then((m) => m.Inventory),
      },
      {
        path: 'tipos',
        canActivate: [roles('ADMIN')],
        data: { types: true },
        title: 'Tipos · Hotel Bahía',
        loadComponent: () => import('./staff/inventory').then((m) => m.Inventory),
      },
      {
        path: 'indicadores',
        canActivate: [roles('ADMIN')],
        title: 'Indicadores · Hotel Bahía',
        loadComponent: () => import('./staff/dashboard').then((m) => m.Dashboard),
      },
      { path: '', pathMatch: 'full', redirectTo: 'recepcion' },
      {
        path: 'recepcion',
        title: 'Recepción · Hotel Bahía',
        loadComponent: () => import('./staff/reception').then((m) => m.Reception),
      },
      {
        path: 'calendario',
        title: 'Ocupación · Hotel Bahía',
        loadComponent: () => import('./staff/calendar').then((m) => m.CalendarPage),
      },
      {
        path: 'dotacion',
        title: 'Dotación · Hotel Bahía',
        loadComponent: () => import('./staff/supplies').then((m) => m.Supplies),
      },
    ],
  },
  {
    path: 'ingresar',
    title: 'Ingresar · Hotel Bahía',
    loadComponent: () => import('./pages/access').then((m) => m.Access),
  },
  {
    path: 'registro',
    title: 'Registro · Hotel Bahía',
    loadComponent: () => import('./pages/access').then((m) => m.Access),
  },
  { path: 'denegado', loadComponent: () => import('./pages/access').then((m) => m.Denied) },
  {
    path: 'mis-reservas',
    canActivate: [roles('GUEST')],
    title: 'Mis reservas · Hotel Bahía',
    loadComponent: () => import('./pages/mine').then((m) => m.Mine),
  },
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
    canActivate: [roles('GUEST')],
    title: 'Reservar · Hotel Bahía',
    loadComponent: () => import('./pages/reserve/reserve').then((m) => m.Reserve),
  },
  {
    path: 'reservas',
    canActivate: [roles()],
    pathMatch: 'full',
    title: 'Consultar reserva · Hotel Bahía',
    loadComponent: () =>
      import('./pages/reservation-lookup/reservation-lookup').then((m) => m.ReservationLookup),
  },
  {
    path: 'reservas/:code',
    canActivate: [roles()],
    title: 'Tu reserva · Hotel Bahía',
    loadComponent: () =>
      import('./pages/reservation-detail/reservation-detail').then((m) => m.ReservationDetail),
  },
  {
    path: '**',
    title: 'Página no encontrada · Hotel Bahía',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
