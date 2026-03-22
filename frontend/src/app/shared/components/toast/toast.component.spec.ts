import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastComponent } from './toast.component';

describe('ToastComponent', () => {
  let component: ToastComponent;
  let fixture: ComponentFixture<ToastComponent>;

  const baseToast = {
    id: 't1',
    type: 'info' as const,
    title: 'Info',
    message: 'Mensaje',
    createdAt: Date.now(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastComponent],
    })
      .overrideComponent(ToastComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ToastComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('toast', baseToast as any);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit toast id on dismiss', () => {
    spyOn(component.dismissed, 'emit');

    component.onDismiss();

    expect(component.dismissed.emit).toHaveBeenCalledWith('t1');
  });

  it('should execute action callback and dismiss', () => {
    const callback = jasmine.createSpy('callback');
    spyOn(component.dismissed, 'emit');
    fixture.componentRef.setInput('toast', {
      ...baseToast,
      action: { label: 'Ver', callback },
    } as any);
    fixture.detectChanges();

    component.onAction();

    expect(callback).toHaveBeenCalled();
    expect(component.dismissed.emit).toHaveBeenCalledWith('t1');
  });

  it('should compute icon and animation classes by type and exit state', () => {
    fixture.componentRef.setInput('toast', {
      ...baseToast,
      type: 'success',
      isExiting: true,
    } as any);
    fixture.detectChanges();

    expect(component.iconConfig().name).toBe('lucideCircleCheck');
    expect(component.progressBarBg()).toBe('bg-emerald-500/20');
    expect(component.animationClass()).toBe('animate-slide-out-right');
  });
});
