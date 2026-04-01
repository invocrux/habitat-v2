import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UserService } from '../../../core/services';
import { AuthService } from '../../../features/login/services/auth.service';
import { environment } from '../../../../environments/environment';

type Theme = 'light' | 'dark' | 'system';

@Component({
  selector: 'app-user-profile-menu',
  imports: [NgIcon],
  templateUrl: './user-profile-menu.component.html',
  styleUrl: './user-profile-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserProfileMenuComponent {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  readonly close = output<void>();
  readonly user = this.userService.user;
  readonly fullName = this.userService.fullName;
  readonly photoUrl = this.userService.photoUrl;
  readonly email = computed(() => this.user()?.email ?? '');
  readonly initials = computed(() => {
    const user = this.user();
    if (!user) return '';
    const first = user.nombre?.charAt(0) ?? '';
    const last = user.apellido?.charAt(0) ?? '';
    return (first + last).toUpperCase();
  });

  readonly workspace = signal('invocrux');
  readonly workspaceInitials = computed(() => {
    const ws = this.workspace();
    return ws.substring(0, 2).toUpperCase();
  });

  readonly currentTheme = signal<Theme>('light');
  readonly appVersion = signal(environment.appVersion);

  onAccountPreferences(): void {
    console.log('Navigate to account preferences');
    this.close.emit();
  }

  onFeaturePreviews(): void {
    console.log('Navigate to feature previews');
    this.close.emit();
  }

  onChangelog(): void {
    console.log('Open changelog');
    this.close.emit();
  }

  setTheme(theme: Theme): void {
    this.currentTheme.set(theme);
    console.log('Theme changed to:', theme);
  }

  onLogout(): void {
    this.authService.logout();
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('backdrop')) {
      this.close.emit();
    }
  }
}
