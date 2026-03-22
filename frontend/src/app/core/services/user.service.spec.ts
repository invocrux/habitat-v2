import { TestBed } from '@angular/core/testing';

import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserService);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should set user and expose computed fields', () => {
    service.setUser({
      id: 'u1',
      nombre: 'Ana',
      apellido: 'Lopez',
      email: 'ana@mail.com',
      rolId: 'r1',
      photoUrl: 'https://photo',
    });

    expect(service.isLoggedIn()).toBeTrue();
    expect(service.idUser()).toBe('u1');
    expect(service.fullName()).toBe('Ana Lopez');
    expect(service.photoUrl()).toBe('https://photo');
  });

  it('should clear user and storage', () => {
    service.setUser({
      id: 'u1',
      nombre: 'Ana',
      apellido: null,
      email: 'ana@mail.com',
      rolId: 'r1',
      photoUrl: '',
    });

    service.clearUser();

    expect(service.user()).toBeNull();
    expect(service.isLoggedIn()).toBeFalse();
    expect(sessionStorage.getItem('current_user')).toBeNull();
  });

  it('should start as logged out when stored json is invalid', () => {
    sessionStorage.setItem('current_user', '{bad-json');
    const invalidService = new UserService();

    expect(invalidService.user()).toBeNull();
  });
});
