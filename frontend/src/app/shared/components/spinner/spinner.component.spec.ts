import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpinnerComponent } from './spinner.component';

describe('SpinnerComponent', () => {
  let component: SpinnerComponent;
  let fixture: ComponentFixture<SpinnerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpinnerComponent],
    })
      .overrideComponent(SpinnerComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(SpinnerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should resolve size classes for sm, md and lg', () => {
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();
    expect(component.sizeClasses()).toBe('w-4 h-4 border-2');

    fixture.componentRef.setInput('size', 'md');
    fixture.detectChanges();
    expect(component.sizeClasses()).toBe('w-8 h-8 border-3');

    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();
    expect(component.sizeClasses()).toBe('w-12 h-12 border-4');
  });
});
