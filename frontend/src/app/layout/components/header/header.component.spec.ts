import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';
import { HeaderService } from '../../../shared/services';
import { UserService } from '../../../core/services';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  const headerServiceMock = {
    title: () => 'Inicio',
    subtitle: () => 'Subtitulo',
    actions: () => undefined,
  };
  const userServiceMock = {
    fullName: () => 'Juan Perez',
    photoUrl: () => '',
    user: () => ({ nombre: 'Juan', apellido: 'Perez' }),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: HeaderService, useValue: headerServiceMock },
        { provide: UserService, useValue: userServiceMock },
      ],
    })
    .overrideComponent(HeaderComponent, {
      set: { template: '' },
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
