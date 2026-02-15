import { Routes } from '@angular/router';
import { FormulacionComponent } from './pages/formulacion/formulacion.component';
import { EjecucionComponent } from './pages/ejecucion/ejecucion.component';
import { FacturacionComponent } from './pages/facturacion/facturacion.component';
import { RechazadosComponent } from './pages/rechazados/rechazados.component';
export const fasesRoutes: Routes = [
  { path: '', redirectTo: 'formulacion', pathMatch: 'full' },
  { path: 'formulacion', component: FormulacionComponent },
  { path: 'ejecucion', component: EjecucionComponent },
  { path: 'facturacion', component: FacturacionComponent },
  { path: 'rechazados', component: RechazadosComponent },
];