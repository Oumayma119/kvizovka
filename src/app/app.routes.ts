import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'history',
    loadComponent: () => import('./history/history.page').then((m) => m.HistoryPage),
  },
  {
    path: 'about',
    loadComponent: () => import('./about/about.page').then((m) => m.AboutPage),
  },
  {
    path: 'lobby/:code',
    loadComponent: () => import('./lobby/lobby.page').then((m) => m.LobbyPage),
  },
  {
    path: 'play/:code',
    loadComponent: () => import('./play/play.page').then((m) => m.PlayPage),
  },
  {
    path: 'results/:code',
    loadComponent: () => import('./results/results.page').then((m) => m.ResultsPage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];
