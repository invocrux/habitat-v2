import { TestBed } from '@angular/core/testing';

import { ToastService } from '../../shared/services';
import { UserService } from './user.service';
import { SockectService } from './socket.service';

describe('SockectService', () => {
  let service: SockectService;
  let toastMock: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['error']);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: UserService,
          useValue: {
            user: null,
            idUser: () => 'user-1',
          },
        },
        { provide: ToastService, useValue: toastMock },
      ],
    });

    service = TestBed.inject(SockectService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should reset progress state to defaults', () => {
    service.progreso.set(60);
    service.mensaje.set('Importando...');
    service.fase.set('MAPEO');

    service.resetProgress();

    expect(service.progreso()).toBe(0);
    expect(service.mensaje()).toBe('');
    expect(service.fase()).toBe('');
  });

  it('should skip joinRoom when socket is already connected', () => {
    (service as any).socket = { connected: true };

    service.joinRoom();

    expect((service as any).socket.connected).toBeTrue();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('should disconnect and clear socket instance', () => {
    const disconnectSpy = jasmine.createSpy('disconnect');
    (service as any).socket = { disconnect: disconnectSpy };
    service.isConnected.set(true);

    service.desconectar();

    expect(disconnectSpy).toHaveBeenCalled();
    expect((service as any).socket).toBeNull();
    expect(service.isConnected()).toBeFalse();
  });

  it('should safely ignore disconnect when socket is null', () => {
    (service as any).socket = null;
    service.isConnected.set(true);

    service.desconectar();

    expect(service.isConnected()).toBeTrue();
  });
});
