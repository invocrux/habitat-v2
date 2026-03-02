import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { UserService, SockectService } from '@core/services';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  private readonly selectedProjectService = inject(SelectedProjectService);
  private readonly userService = inject(UserService);
  private readonly socketService = inject(SockectService);
  
  title = 'habitat-v2';

  ngOnInit(): void {
    // Restaurar proyecto seleccionado desde localStorage
    this.selectedProjectService.restore();

    // Reconectar socket si hay usuario logueado (ej: después de recargar la página)
    if (this.userService.isLoggedIn()) {
      this.socketService.joinRoom();
    }
  }
}
