import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';
import { unsavedChangesGuard } from './core/ui/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Iniciar sesión',
    loadComponent: () => import('./features/login/login.component'),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell.component'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component'),
      },
      {
        path: 'productos',
        children: [
          {
            path: '',
            title: 'Productos',
            loadComponent: () => import('./features/products/product-list.component'),
          },
          {
            path: 'nuevo',
            title: 'Nuevo producto',
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () => import('./features/products/product-form.component'),
          },
          {
            path: ':slug/editar',
            title: 'Editar producto',
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () => import('./features/products/product-form.component'),
          },
          {
            path: ':slug',
            title: 'Detalle de producto',
            loadComponent: () => import('./features/products/product-detail.component'),
          },
        ],
      },
      {
        path: 'categorias',
        title: 'Categorías',
        loadComponent: () => import('./features/categories/categories.component'),
      },
      {
        path: 'usuarios',
        title: 'Usuarios',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/users.component'),
      },
      {
        path: 'sistema',
        title: 'Estado del sistema',
        loadComponent: () => import('./features/system/system.component'),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
