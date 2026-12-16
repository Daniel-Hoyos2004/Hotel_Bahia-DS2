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
    path: '**',
    title: 'Página no encontrada · Hotel Bahía',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
