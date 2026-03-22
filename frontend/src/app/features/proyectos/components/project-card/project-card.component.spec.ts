import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectCardComponent } from './project-card.component';
import { ListarProyectos } from '../../utils';

describe('ProjectCardComponent', () => {
  let component: ProjectCardComponent;
  let fixture: ComponentFixture<ProjectCardComponent>;

  const mockProyecto: ListarProyectos = {
    id: 'project-1',
    nombre: 'Proyecto Test',
    creadoPor: 'Ana Lopez',
    totalBeneficiarios: 12,
    fotoCreadoPor: '',
    estado: 'EJECUCION',
    fechaCreacion: '2026-01-01T00:00:00.000Z',
    fechaActualizacion: '',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectCardComponent],
    })
      .overrideComponent(ProjectCardComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ProjectCardComponent);
    fixture.componentRef.setInput('proyecto', mockProyecto);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should map project values and computed initials', () => {
    expect(component.nombre()).toBe('Proyecto Test');
    expect(component.creadoPor()).toBe('Ana Lopez');
    expect(component.totalBeneficiarios()).toBe(12);
    expect(component.iniciales()).toBe('AL');
  });

  it('should fallback to formulacion for invalid estado', () => {
    fixture.componentRef.setInput('proyecto', {
      ...mockProyecto,
      estado: 'DESCONOCIDO',
    });
    fixture.detectChanges();

    expect(component.estado()).toBe('FORMULACION');
    expect(component.progreso()).toBe(10);
  });

  it('should return default update text when date is missing', () => {
    expect(component.ultimaActualizacion()).toBe('Sin actualización');
  });

  it('should toggle and close menu', () => {
    const stopPropagation = jasmine.createSpy('stopPropagation');

    component.toggleMenu({ stopPropagation } as unknown as MouseEvent);
    expect(stopPropagation).toHaveBeenCalled();
    expect(component.showMenu()).toBeTrue();

    component.closeMenu();
    expect(component.showMenu()).toBeFalse();
  });

  it('should emit actions with the project id', () => {
    spyOn(component.verDetalles, 'emit');
    spyOn(component.menuAction, 'emit');

    component.onVerDetalles();
    component.onMenuAction('history');

    expect(component.verDetalles.emit).toHaveBeenCalledWith('project-1');
    expect(component.menuAction.emit).toHaveBeenCalledWith({
      projectId: 'project-1',
      action: 'history',
    });
  });
});
