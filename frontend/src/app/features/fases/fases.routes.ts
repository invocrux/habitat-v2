import { Routes } from '@angular/router';
import { FaseLayoutComponent } from './pages/fase-layout/fase-layout.component';

export const fasesRoutes: Routes = [
  { path: '', redirectTo: 'formulacion', pathMatch: 'full' },
  { 
    path: 'formulacion', 
    component: FaseLayoutComponent,
    data: { fase: 'FORMULACION' }
  },
  { 
    path: 'ejecucion', 
    component: FaseLayoutComponent,
    data: { fase: 'EJECUCION' }
  },
  { 
    path: 'facturacion', 
    component: FaseLayoutComponent,
    data: { fase: 'FACTURACION' }
  },
  { 
    path: 'rechazados', 
    component: FaseLayoutComponent,
    data: { fase: 'RECHAZADO' }
  },
];
