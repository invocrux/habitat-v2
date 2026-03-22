import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActivityCardComponent } from './activity-card.component';

describe('ActivityCardComponent', () => {
  let component: ActivityCardComponent;
  let fixture: ComponentFixture<ActivityCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActivityCardComponent],
    })
      .overrideComponent(ActivityCardComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ActivityCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose activity list', () => {
    expect(component.activities.length).toBe(3);
    expect(component.activities[0]?.title).toContain('Nueva solicitud');
  });

  it('should return border class by activity color', () => {
    expect(component.getBorderColorClass('orange')).toBe('border-primary-500');
    expect(component.getBorderColorClass('emerald')).toBe('border-emerald-500');
    expect(component.getBorderColorClass('blue')).toBe('border-blue-500');
  });
});
