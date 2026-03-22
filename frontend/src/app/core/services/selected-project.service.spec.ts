import { TestBed } from '@angular/core/testing';

import { SelectedProjectService } from './selected-project.service';

describe('SelectedProjectService', () => {
  let service: SelectedProjectService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(SelectedProjectService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should select project and persist it in localStorage', () => {
    service.select({ id: 'p1', nombre: 'Proyecto Uno' });

    expect(service.hasSelection()).toBeTrue();
    expect(service.projectId()).toBe('p1');
    expect(localStorage.getItem('selectedProjectId')).toBe('p1');
    expect(localStorage.getItem('selectedProjectName')).toBe('Proyecto Uno');
  });

  it('should clear selection and remove localStorage keys', () => {
    service.select({ id: 'p1', nombre: 'Proyecto Uno' });

    service.clear();

    expect(service.hasSelection()).toBeFalse();
    expect(service.projectId()).toBeNull();
    expect(localStorage.getItem('selectedProjectId')).toBeNull();
    expect(localStorage.getItem('selectedProjectName')).toBeNull();
  });

  it('should restore selection from localStorage', () => {
    localStorage.setItem('selectedProjectId', 'p2');
    localStorage.setItem('selectedProjectName', 'Proyecto Dos');

    service.restore();

    expect(service.hasSelection()).toBeTrue();
    expect(service.projectId()).toBe('p2');
    expect(service.selectedProject()).toEqual({ id: 'p2', nombre: 'Proyecto Dos' });
  });

  it('should not restore when localStorage is incomplete', () => {
    localStorage.setItem('selectedProjectId', 'p3');

    service.restore();

    expect(service.hasSelection()).toBeFalse();
    expect(service.projectId()).toBeNull();
  });
});
