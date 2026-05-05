import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/components/main-layout/main-layout.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Auth routes (public) - /auth/login, /auth/register, etc.
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/login/login.routes').then((m) => m.loginRoutes),
  },

  // Protected routes with MainLayout
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadChildren: () =>
          import('./features/home/home.routes').then((m) => m.homeRoutes),
      },
      {
        path: 'proyectos',
        loadChildren: () =>
          import('./features/proyectos/proyectos.routes').then((m) => m.proyectosRoutes),
      },
      {
        path: 'fases',
        loadChildren: () =>
          import('./features/fases/fases.routes').then((m) => m.fasesRoutes),
      },
      {
        path: 'config',
        loadChildren: () =>
          import('./features/config/config.routes').then((m) => m.configRoutes),
      },
      {
        path: 'users',
        loadChildren: () =>
          import('./features/users/users.routes').then((m) => m.usersRoutes),
      },
      {
        path: 'consolidado',
        loadChildren: () =>
          import('./features/consolidado/consolidado.routes').then((m) => m.consolidadoRoutes),
      },
      {
        path: 'historial',
        loadChildren: () =>
          import('./features/historial/historial.routes').then((m) => m.historialRoutes),
      },
      {
        path: 'proyectos',
        loadChildren: () =>
          import('./features/proyectos/proyectos.routes').then((m) => m.proyectosRoutes),
      },
    ],
  },

  // Fallback - redirect to auth/login
  { path: '**', redirectTo: 'auth/login' },
];
