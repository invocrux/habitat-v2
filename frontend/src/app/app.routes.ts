import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/components/main-layout/main-layout.component';
export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', loadChildren: () => import('./features/home/home.routes').then(m => m.homeRoutes) },
      { path: 'fases', loadChildren: () => import('./features/fases/fases.routes').then(m => m.fasesRoutes) },
      { path: 'config', loadChildren: () => import('./features/config/config.routes').then(m => m.configRoutes) },
      { path: 'users', loadChildren: () => import('./features/users/users.routes').then(m => m.usersRoutes) },
    ]
  }
];