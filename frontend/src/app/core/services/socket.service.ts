import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { UserService } from './user.service';
import { io, Socket } from 'socket.io-client';
import { ToastService } from '../../shared/services';
import { ProgressPayload } from '../utils/interfaces-core-service';

@Injectable({
  providedIn: 'root',
})
export class SockectService {
  private readonly SOCKET_URL = environment.CONNECTIOS[0].API.replace('/api', '');
  private readonly currentUser = inject(UserService);
  private readonly toast = inject(ToastService);
  private socket: Socket | null = null;

  progreso = signal<number>(0);
  mensaje = signal<string>('');
  fase = signal<string>('');
  isConnected = signal<boolean>(false);
  constructor() {}

  joinRoom(): void {
    if (this.socket?.connected) return;

    if (!this.currentUser.user) {
      this.toast.error({
        title: 'Error',
        message: 'No hay usuario logueado para conectar al socket',
      });
    }

    this.socket = io(this.SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      this.isConnected.set(true);
      console.log('🔌 Socket conectado, uniéndose a room:', this.currentUser.idUser());
      this.socket?.emit('join', this.currentUser.idUser());
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });

    this.socket.on('import-progress', (payload: ProgressPayload) => {
      console.log('📥 Recibido import-progress:', payload);
      this.progreso.set(payload.progress);
      this.mensaje.set(payload.message);
      this.fase.set(payload.fase);
    });
  }

  resetProgress(): void {
    this.progreso.set(0);
    this.mensaje.set('');
    this.fase.set('');
  }

  desconectar(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected.set(false);
    }
  }
}
