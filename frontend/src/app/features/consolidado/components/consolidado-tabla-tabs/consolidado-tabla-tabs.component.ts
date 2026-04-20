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

  selectTab(tablaId: string): void {
    this.tabChanged.emit(tablaId);
  }
}
