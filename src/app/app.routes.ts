import { Routes } from '@angular/router';

import { onlyLoggedIn, onlyLoggedOut } from './core/guards';
import { TextKey } from './i18n/languages';

const title = (key: TextKey) => key;

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: '',
    canActivate: [onlyLoggedOut],
    loadComponent: () =>
      import('./components/public-page').then((component) => component.PublicPage),
    children: [
      {
        path: 'login',
        title: title('app.titles.login'),
        loadComponent: () => import('./pages/login').then((page) => page.LoginPage),
      },
      {
        path: 'register',
        title: title('app.titles.register'),
        loadComponent: () => import('./pages/register').then((page) => page.RegisterPage),
      },
    ],
  },
  {
    path: '',
    canActivate: [onlyLoggedIn],
    loadComponent: () => import('./components/layout').then((component) => component.Layout),
    children: [
      {
        path: 'dashboard',
        title: title('app.titles.dashboard'),
        loadComponent: () => import('./pages/dashboard').then((page) => page.DashboardPage),
      },
      {
        path: 'settings',
        title: title('app.titles.settings'),
        loadComponent: () => import('./pages/settings').then((page) => page.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
