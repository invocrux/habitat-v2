import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY, of } from 'rxjs';

import { ProyectosComponent } from './proyectos.component';
import { ProyectoService } from '../services/proyecto.service';
import { ErrorHandlerService, HeaderService, ToastService } from '../../../shared/services';
import { SelectedProjectService } from '@core/services/selected-project.service';

describe('ProyectosComponent', () => {
  let component: ProyectosComponent;
  let fixture: ComponentFixture<ProyectosComponent>;

  const proyectoServiceMock = {
    listarProyectos: jasmine.createSpy('listarProyectos').and.returnValue(of([])),
    duplicarProyecto: jasmine.createSpy('duplicarProyecto').and.returnValue(of({ idProyecto: 'p2' })),
    eliminarProyecto: jasmine.createSpy('eliminarProyecto').and.returnValue(of({ message: 'ok' })),
  };
  const headerServiceMock = { set: jasmine.createSpy('set') };
  const toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'info']);
  const errorHandlerMock = { handle: jasmine.createSpy('handle').and.returnValue(EMPTY) };
  const selectedProjectMock = { select: jasmine.createSpy('select') };
  const routerMock = jasmine.createSpyObj<Router>('Router', ['navigate']);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectosComponent],
      providers: [
        { provide: ProyectoService, useValue: proyectoServiceMock },
        { provide: HeaderService, useValue: headerServiceMock },
        { provide: ToastService, useValue: toastMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
        { provide: SelectedProjectService, useValue: selectedProjectMock },
        { provide: Router, useValue: routerMock },
      ],
    })
    .overrideComponent(ProyectosComponent, {
      set: { template: '' },
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProyectosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
