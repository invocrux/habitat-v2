import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WelcomeConsolidadoComponent } from './welcome-consolidado.component';

describe('WelcomeConsolidadoComponent', () => {
  let component: WelcomeConsolidadoComponent;
  let fixture: ComponentFixture<WelcomeConsolidadoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WelcomeConsolidadoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(WelcomeConsolidadoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit createTableRequested', () => {
    const emitSpy = spyOn(component.createTableRequested, 'emit');

    component.onCreateTable();

    expect(emitSpy).toHaveBeenCalled();
  });
});
