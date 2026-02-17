import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell } from '@ng-icons/lucide';

interface UserInfo {
  name: string;
  role: string;
  initials: string;
  avatarColor: string;
}

@Component({
  selector: 'app-header',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideBell })],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  pageTitle = input('Inicio');
  pageSubtitle = input('Operational Overview');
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
