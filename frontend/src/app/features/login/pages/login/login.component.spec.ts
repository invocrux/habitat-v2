import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY, of } from 'rxjs';

import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { ErrorHandlerService } from '../../../../shared/services';
import { GoogleAuthService } from '../../services/google-auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  const authServiceMock = {
    login: jasmine.createSpy('login').and.returnValue(of({})),
  };
  const routerMock = jasmine.createSpyObj<Router>('Router', ['navigate']);
  const errorHandlerMock = {
    handle: jasmine.createSpy('handle').and.returnValue(EMPTY),
  };
  const googleAuthMock = {
    initialize: jasmine.createSpy('initialize').and.returnValue(Promise.resolve()),
    signIn: jasmine.createSpy('signIn'),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
        { provide: GoogleAuthService, useValue: googleAuthMock },
      ],
    })
    .overrideComponent(LoginComponent, {
      set: { template: '' },
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
