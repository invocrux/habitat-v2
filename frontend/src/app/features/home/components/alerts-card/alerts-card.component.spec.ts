import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AlertsCardComponent } from './alerts-card.component';

describe('AlertsCardComponent', () => {
  let component: AlertsCardComponent;
  let fixture: ComponentFixture<AlertsCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertsCardComponent],
    })
      .overrideComponent(AlertsCardComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AlertsCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose expected static alerts data', () => {
    expect(component.criticalCount).toBe(3);
    expect(component.alerts.length).toBe(2);
    expect(component.alerts[0]?.type).toBe('critical');
  });

  it('should map icon and classes by alert type', () => {
    expect(component.getIcon('critical')).toBe('lucideCircleAlert');
    expect(component.getIcon('warning')).toBe('lucideClock');

    expect(component.getAlertClasses('critical')).toContain('bg-red-50/50');
    expect(component.getAlertClasses('warning')).toContain('bg-amber-50/50');

    expect(component.getIconClasses('critical')).toBe('text-red-500');
    expect(component.getIconClasses('warning')).toBe('text-amber-500');
  });
});
