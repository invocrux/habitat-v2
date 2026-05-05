import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideLayoutDashboard,
  lucidePencilRuler,
  lucideHardHat,
  lucideReceipt,
  lucideBan,
  lucideUsers,
  lucideSettings,
  lucidePanelLeft,
  lucideBlocks,
  lucideChartPie,
  lucideHistory,
} from '@ng-icons/lucide';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  viewProviders: [provideIcons({
    lucideLayoutDashboard,
    lucidePencilRuler,
    lucideHardHat,
    lucideReceipt,
    lucideBan,
    lucideUsers,
    lucideSettings,
    lucidePanelLeft,
    lucideBlocks,
    lucideChartPie,
    lucideHistory,
  })],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  isCollapsed = signal(true);

  readonly navItems: NavItem[] = [
    { label: 'Inicio', route: '/home', icon: 'lucideBlocks' },
    { label: 'Proyectos', route: '/proyectos', icon: 'lucideLayoutDashboard' },
    { label: 'Formulación', route: '/fases/formulacion', icon: 'lucidePencilRuler' },
    { label: 'Ejecución', route: '/fases/ejecucion', icon: 'lucideHardHat' },
    { label: 'Facturación', route: '/fases/facturacion', icon: 'lucideReceipt' },
    { label: 'Rechazados', route: '/fases/rechazados', icon: 'lucideBan' },
    { label: 'Consolidado', route: '/consolidado', icon: 'lucideChartPie' },
    { label: 'Historial', route: '/historial', icon: 'lucideHistory' },
    { label: 'Usuarios', route: '/users', icon: 'lucideUsers' },
  ];

  readonly configItem: NavItem = {
    label: 'Configuración',
    route: '/config',
    icon: 'lucideSettings'
  };

  toggleSidebar(): void {
    this.isCollapsed.update(v => !v);
  }
}
