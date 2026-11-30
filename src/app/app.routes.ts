import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'history',
    loadComponent: () => import('./history/history.page').then((m) => m.HistoryPage),
  },
  {
    path: 'about',
    loadComponent: () => import('./about/about.page').then((m) => m.AboutPage),
  },
  {
    path: '',
    redirectTo: 'history',
    pathMatch: 'full',
  },
];
