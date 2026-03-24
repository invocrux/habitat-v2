import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { SelectedProjectService, UserService } from '@core/services';
import { AsistenteService } from '../../services/asistente.service';
import { ConversacionHistorialService } from '../../services/conversacion-historial.service';
import { ChatLayoutComponent } from './chat-layout.component';

describe('ChatLayoutComponent', () => {
  let component: ChatLayoutComponent;
  let fixture: ComponentFixture<ChatLayoutComponent>;

  const asistenteServiceMock = {
    getSession: jasmine.createSpy('getSession').and.returnValue(
      of({ success: true, data: { chatHistory: [] }, timeStamp: 't' }),
    ),
    sendMessage: jasmine.createSpy('sendMessage').and.returnValue(
      of({
        success: true,
        data: { respuesta: 'respuesta IA', toolsEjecutadas: [], duracionMs: 10, timestamp: 't' },
        timeStamp: 't',
      }),
    ),
    clearSession: jasmine.createSpy('clearSession').and.returnValue(of({ success: true })),
  };

  const userServiceMock = {
    idUser: jasmine.createSpy('idUser').and.returnValue('user-1'),
  };

  const selectedProjectServiceMock = {
    selectedProject: jasmine.createSpy('selectedProject').and.returnValue({ id: 'p1', nombre: 'Proyecto 1' }),
  };

  const historialServiceMock = {
    listar: jasmine.createSpy('listar').and.returnValue(of([])),
    obtener: jasmine.createSpy('obtener').and.returnValue(of({ id: '1', titulo: 'test', mensajes: [], mensajeCount: 0, fechaCreacion: '' })),
    archivar: jasmine.createSpy('archivar').and.returnValue(of({ id: 'new-1' })),
    eliminar: jasmine.createSpy('eliminar').and.returnValue(of({ message: 'ok' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatLayoutComponent],
      providers: [
        { provide: AsistenteService, useValue: asistenteServiceMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: SelectedProjectService, useValue: selectedProjectServiceMock },
        { provide: ConversacionHistorialService, useValue: historialServiceMock },
      ],
    })
      .overrideComponent(ChatLayoutComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatLayoutComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load session when chat opens', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    expect(asistenteServiceMock.getSession).toHaveBeenCalledWith('user-1');
  });

  it('should emit close when backdrop is clicked', () => {
    spyOn(component.closed, 'emit');
    const event = {
      target: {
        classList: {
          contains: (name: string) => name === 'chat-backdrop',
        },
      },
    } as unknown as MouseEvent;

    component.onBackdropClick(event);

    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should send message and append assistant response', () => {
    asistenteServiceMock.sendMessage.and.returnValue(
      of({
        success: true,
        data: { respuesta: 'respuesta IA', toolsEjecutadas: [], duracionMs: 10, timestamp: 't' },
        timeStamp: 't',
      }),
    );

    component.onMessageSent('Hola IA');

    expect(asistenteServiceMock.sendMessage).toHaveBeenCalledWith('user-1', 'Hola IA', {
      proyectoId: 'p1',
      proyectoNombre: 'Proyecto 1',
    });
    expect(component.messages().at(-1)?.role).toBe('assistant');
    expect(component.messages().at(-1)?.content).toBe('respuesta IA');
  });

  it('should append fallback message when send fails', () => {
    asistenteServiceMock.sendMessage.and.returnValue(throwError(() => new Error('network')));

    component.onMessageSent('Hola IA');

    expect(component.messages().at(-1)?.role).toBe('assistant');
    expect(component.messages().at(-1)?.content).toContain('no pude conectar');
    expect(component.isLoading()).toBeFalse();
  });

  it('should clear messages and call clearSession on new chat', () => {
    component.messages.set([{ role: 'user', content: 'hola' }]);
    component.hasMessages.set(true);

    component.onNewChat();

    // Archives first, then clears
    expect(historialServiceMock.archivar).toHaveBeenCalledWith('user-1', [{ role: 'user', content: 'hola' }]);
    expect(component.messages()).toEqual([]);
    expect(component.hasMessages()).toBeFalse();
    expect(asistenteServiceMock.clearSession).toHaveBeenCalledWith('user-1');
  });
});
