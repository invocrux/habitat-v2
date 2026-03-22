import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectCardMenuComponent } from './project-card-menu.component';

describe('ProjectCardMenuComponent', () => {
  let component: ProjectCardMenuComponent;
  let fixture: ComponentFixture<ProjectCardMenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectCardMenuComponent],
    })
      .overrideComponent(ProjectCardMenuComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ProjectCardMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit selected action and close menu', () => {
    spyOn(component.action, 'emit');
    spyOn(component.close, 'emit');

    component.onAction('duplicate');

    expect(component.action.emit).toHaveBeenCalledWith('duplicate');
    expect(component.close.emit).toHaveBeenCalled();
  });

  it('should close when backdrop is clicked', () => {
    const closeSpy = spyOn(component.close, 'emit');
    const target = document.createElement('div');
    target.classList.add('backdrop');

    component.onBackdropClick({ target } as unknown as MouseEvent);

    expect(closeSpy).toHaveBeenCalled();
  });

  it('should not close when non-backdrop is clicked', () => {
    const closeSpy = spyOn(component.close, 'emit');
    const target = document.createElement('div');

    component.onBackdropClick({ target } as unknown as MouseEvent);

    expect(closeSpy).not.toHaveBeenCalled();
  });
});
