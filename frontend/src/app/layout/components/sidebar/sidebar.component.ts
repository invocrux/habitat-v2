import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  readonly navItems: NavItem[] = [
    { label: 'Inicio', route: '/home' },
    { label: 'Formulación', route: '/fases/formulacion' },
    { label: 'Ejecución', route: '/fases/ejecucion' },
    { label: 'Facturación', route: '/fases/facturacion' },
    { label: 'Rechazados', route: '/fases/rechazados' },
    { label: 'Usuarios', route: '/users' },
    { label: 'Configuración', route: '/config' },
  ];
}
