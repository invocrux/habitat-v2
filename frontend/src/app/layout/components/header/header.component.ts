import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideBot } from '@ng-icons/lucide';
import { HeaderService } from '../../../shared/services';
import { UserService } from '../../../core/services';
import { UserProfileMenuComponent } from '../user-profile-menu/user-profile-menu.component';
import { ChatLayoutComponent } from '@features/asistente-habitat/components';

@Component({
  selector: 'app-header',
  imports: [NgIcon, NgTemplateOutlet, UserProfileMenuComponent, ChatLayoutComponent],
  viewProviders: [provideIcons({ lucideBell, lucideBot })],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly headerService = inject(HeaderService);
  private readonly userService = inject(UserService);

  // Exposed signals from service
  readonly pageTitle = this.headerService.title;
  readonly pageSubtitle = this.headerService.subtitle;
  readonly actions = this.headerService.actions;

  // User info from UserService
  readonly fullName = this.userService.fullName;
  readonly photoUrl = this.userService.photoUrl;

  readonly initials = computed(() => {
    const user = this.userService.user();
    if (!user) return '';
    const first = user.nombre?.charAt(0) ?? '';
    const last = user.apellido?.charAt(0) ?? '';
    return (first + last).toUpperCase();
  });

  readonly userRole = computed(() => {
    // TODO: Map rolId to role name when role service is available
    return 'Project Manager';
  });

  readonly hasNotifications = signal(true);
  readonly showUserMenu = signal(false);
  readonly showAsistente = signal(false);

  onNotificationsClick(): void {
    // TODO: Implementar lógica de notificaciones
  }

  onUserMenuClick(): void {
    this.showUserMenu.set(true);
  }

  onCloseUserMenu(): void {
    this.showUserMenu.set(false);
  }

  onAsistenteClick(): void {
    this.showAsistente.set(true);
  }

  onCloseAsistente(): void {
    this.showAsistente.set(false);
  }
}
