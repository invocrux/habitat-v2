import { TestBed } from '@angular/core/testing';

import { HeaderService } from './header.service';

describe('HeaderService', () => {
  let service: HeaderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HeaderService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should set header state', () => {
    service.set({
      title: 'Proyectos',
      subtitle: 'Gestion',
    });

    expect(service.title()).toBe('Proyectos');
    expect(service.subtitle()).toBe('Gestion');
  });

  it('should reset header to defaults', () => {
    service.set({ title: 'Custom', subtitle: 'Sub' });

    service.reset();

    expect(service.title()).toBe('Inicio');
    expect(service.subtitle()).toBeUndefined();
    expect(service.actions()).toBeUndefined();
  });
});
