import { inject, Injectable } from '@angular/core';
import {
  IBodyLogin,
  IBodyNewUserRegister,
  IResponseLogin,
  IUploadPassword,
} from '../utils/interfaces';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment.local';

const API = environment.CONNECTIOS[0].API;

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private readonly http = inject(HttpClient);
  constructor() {}


  registerUserfromLogin(body: IBodyNewUserRegister): Observable<void> {
    const url = `${API}/auth/registrarse`;
    return this.http.post<void>(url, body);
  }

  uploadPasswordUser(body: IUploadPassword, id: string): Observable<void>{
    const url = `${API}/usuarios/${id}/contrasena`;
    return this.http.put<void>(url, body);
  }
}
