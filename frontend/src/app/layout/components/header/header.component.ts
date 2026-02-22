import { Component, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell } from '@ng-icons/lucide';
import { HeaderService } from '../../../shared/services';

interface UserInfo {
  name: string;
  role: string;
  initials: string;
  avatarColor: string;
}

@Component({
  selector: 'app-header',
  imports: [NgIcon, NgTemplateOutlet],
  viewProviders: [provideIcons({ lucideBell })],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  private readonly headerService = inject(HeaderService);

  // Exposed signals from service
  readonly pageTitle = this.headerService.title;
  readonly pageSubtitle = this.headerService.subtitle;
  readonly actions = this.headerService.actions;

  user = input<UserInfo>({
    name: 'Carlos Méndez',
    role: 'Project Manager',
    initials: 'CM',
    avatarColor: 'bg-orange-400'
  });

  hasNotifications = true;

  onNotificationsClick(): void {
    // TODO: Implementar lógica de notificaciones
  }

  onUserMenuClick(): void {
    // TODO: Implementar menú de usuario
  }
}
