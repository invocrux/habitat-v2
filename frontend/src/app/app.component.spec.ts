import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { SockectService, UserService } from '@core/services';

describe('AppComponent', () => {
  let selectedProjectServiceMock: jasmine.SpyObj<SelectedProjectService>;
  let socketServiceMock: jasmine.SpyObj<SockectService>;
  let userServiceMock: { isLoggedIn: jasmine.Spy };

  beforeEach(async () => {
    selectedProjectServiceMock = jasmine.createSpyObj<SelectedProjectService>('SelectedProjectService', ['restore']);
    socketServiceMock = jasmine.createSpyObj<SockectService>('SockectService', ['joinRoom']);
    userServiceMock = {
      isLoggedIn: jasmine.createSpy('isLoggedIn').and.returnValue(false),
    };

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: SelectedProjectService, useValue: selectedProjectServiceMock },
        { provide: SockectService, useValue: socketServiceMock },
        { provide: UserService, useValue: userServiceMock },
      ],
    })
      .overrideComponent(AppComponent, {
        set: { template: '' },
      })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'habitat-v2' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('habitat-v2');
  });

  it('should restore selected project on init', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(selectedProjectServiceMock.restore).toHaveBeenCalled();
  });

  it('should reconnect socket when user is logged in', () => {
    userServiceMock.isLoggedIn.and.returnValue(true);

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(socketServiceMock.joinRoom).toHaveBeenCalled();
  });
});
