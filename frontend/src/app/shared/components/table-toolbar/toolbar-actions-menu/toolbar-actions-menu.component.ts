import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboardList, lucideFileSpreadsheet, lucidePlus, lucideUpload } from '@ng-icons/lucide';

export type ToolbarAction = 'addField' | 'bulkEdit' | 'exportCsv' | 'exportExcel' | 'import';

@Component({
  selector: 'app-toolbar-actions-menu',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucidePlus, lucideClipboardList, lucideFileSpreadsheet, lucideUpload })],
  templateUrl: './toolbar-actions-menu.component.html',
  styleUrl: './toolbar-actions-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolbarActionsMenuComponent {
  readonly close = output<void>();
  readonly action = output<ToolbarAction>();

  onAction(actionType: ToolbarAction): void {
    this.action.emit(actionType);
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('backdrop')) {
      this.close.emit();
    }
  }
}
