import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AlertComponent } from './alert.component';

describe('AlertComponent', () => {
  let component: AlertComponent;
  let fixture: ComponentFixture<AlertComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertComponent],
    })
      .overrideComponent(AlertComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AlertComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', 'Mensaje de alerta');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compute config by type', () => {
    fixture.componentRef.setInput('type', 'error');
    fixture.detectChanges();

    const cfg = component.config();
    expect(cfg.icon).toBe('lucideCircleAlert');
    expect(cfg.bgColor).toBe('bg-red-50');
  });

  it('should emit dismissed event', () => {
    spyOn(component.dismissed, 'emit');

    component.onDismiss();

    expect(component.dismissed.emit).toHaveBeenCalled();
  });
});
