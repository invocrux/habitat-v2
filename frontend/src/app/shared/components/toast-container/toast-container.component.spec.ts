import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastService } from '../../services/toast.service';
import { ToastContainerComponent } from './toast-container.component';

describe('ToastContainerComponent', () => {
  let component: ToastContainerComponent;
  let fixture: ComponentFixture<ToastContainerComponent>;

  const toastServiceMock = {
    toasts: () => [],
    dismiss: jasmine.createSpy('dismiss'),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastContainerComponent],
      providers: [{ provide: ToastService, useValue: toastServiceMock }],
    })
      .overrideComponent(ToastContainerComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ToastContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should delegate dismiss call to ToastService', () => {
    component.onDismiss('toast-1');

    expect(toastServiceMock.dismiss).toHaveBeenCalledWith('toast-1');
  });
});
