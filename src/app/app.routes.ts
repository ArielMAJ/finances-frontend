import { Routes } from '@angular/router';

import { onlyLoggedIn, onlyLoggedOut } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    title: 'Entrar | Finances Manager',
    canActivate: [onlyLoggedOut],
    loadComponent: () => import('./pages/login').then((page) => page.LoginPage),
  },
  {
    path: 'register',
    title: 'Criar conta | Finances Manager',
    canActivate: [onlyLoggedOut],
    loadComponent: () => import('./pages/register').then((page) => page.RegisterPage),
  },
  {
    path: '',
    canActivate: [onlyLoggedIn],
    loadComponent: () => import('./components/layout').then((component) => component.Layout),
    children: [
      {
        path: 'dashboard',
        title: 'Extrato | Finances Manager',
        loadComponent: () => import('./pages/dashboard').then((page) => page.DashboardPage),
      },
      {
        path: 'settings',
        title: 'Minha conta | Finances Manager',
        loadComponent: () => import('./pages/settings').then((page) => page.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
