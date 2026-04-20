import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopy, lucideDownload, lucideHistory, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';

export type ProjectCardAction = 'edit' | 'duplicate' | 'history' | 'export' | 'delete';

@Component({
  selector: 'app-project-card-menu',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucidePencil, lucideCopy, lucideHistory, lucideDownload, lucideTrash2 })],
  templateUrl: './project-card-menu.component.html',
  styleUrl: './project-card-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectCardMenuComponent {
  readonly close = output<void>();
  readonly action = output<ProjectCardAction>();

  onAction(actionType: ProjectCardAction): void {
    this.action.emit(actionType);
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('backdrop')) {
      this.close.emit();
    }
  }
}
