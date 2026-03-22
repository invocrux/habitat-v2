import { fakeAsync, TestBed, tick } from '@angular/core/testing';

import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should add success toast with defaults', () => {
    service.success();

    const toast = service.toasts()[0];
    expect(toast.type).toBe('success');
    expect(toast.title).toBe('Operación exitosa');
    expect(toast.duration).toBe(5000);
  });

  it('should keep error toast persistent by default', () => {
    service.error({ message: 'Fallo' });

    const toast = service.toasts()[0];
    expect(toast.type).toBe('error');
    expect(toast.duration).toBe(0);
    expect(toast.message).toBe('Fallo');
  });

  it('should dismiss one toast with exit animation', fakeAsync(() => {
    const id = service.info({ duration: 0 });
    expect(service.toasts().length).toBe(1);

    service.dismiss(id);
    expect(service.toasts()[0].isExiting).toBeTrue();

    tick(300);
    expect(service.toasts().length).toBe(0);
  }));

  it('should auto dismiss toast after duration', fakeAsync(() => {
    service.warning({ duration: 50 });
    expect(service.toasts().length).toBe(1);

    tick(50);
    tick(300);

    expect(service.toasts().length).toBe(0);
  }));
});
