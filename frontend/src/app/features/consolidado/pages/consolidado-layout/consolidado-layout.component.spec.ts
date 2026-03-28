import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HeaderService } from '@shared/services/header.service';
import { SelectedProjectService } from '@core/services/selected-project.service';

import { ConsolidadoLayoutComponent } from './consolidado-layout.component';

describe('ConsolidadoLayoutComponent', () => {
  let component: ConsolidadoLayoutComponent;
  let fixture: ComponentFixture<ConsolidadoLayoutComponent>;
  let headerServiceMock: jasmine.SpyObj<HeaderService>;

  beforeEach(async () => {
    headerServiceMock = jasmine.createSpyObj<HeaderService>('HeaderService', ['set']);

    await TestBed.configureTestingModule({
      imports: [ConsolidadoLayoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: HeaderService, useValue: headerServiceMock },
        { provide: SelectedProjectService, useValue: { projectId: () => null } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsolidadoLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should configure header on init', () => {
    expect(headerServiceMock.set).toHaveBeenCalledWith({
      title: 'Consolidado',
      subtitle: 'Vista consolidada para crear y gestionar tablas dinamicas.',
    });
  });
});
