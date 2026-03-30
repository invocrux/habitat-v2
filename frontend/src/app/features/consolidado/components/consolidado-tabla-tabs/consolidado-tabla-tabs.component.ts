import { Component, input, output } from '@angular/core';
import { TablaConsolidada } from '../../services/consolidado.service';

@Component({
  selector: 'app-consolidado-tabla-tabs',
  standalone: true,
  imports: [],
  templateUrl: './consolidado-tabla-tabs.component.html',
  styleUrl: './consolidado-tabla-tabs.component.scss',
})
export class ConsolidadoTablaTabsComponent {
  tables = input.required<TablaConsolidada[]>();
  activeTabId = input.required<string>();
  tabChanged = output<string>();

  getTabClass(tablaId: string): string {
    const base = 'px-5 py-2 rounded-lg text-sm transition-all';
    if (tablaId === this.activeTabId()) {
      return `${base} font-bold bg-primary-500 text-white shadow-sm`;
    }
    return `${base} font-medium text-slate-500 hover:bg-white`;
  }

  selectTab(tablaId: string): void {
    this.tabChanged.emit(tablaId);
  }
}
