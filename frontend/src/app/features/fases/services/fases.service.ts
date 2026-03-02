import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { BeneficiariosRequest, BeneficiariosResponse } from '../utils/interface';
const API = environment.CONNECTIOS[0].API;
@Injectable({
  providedIn: 'root',
})
export class FasesService {
  private readonly http = inject(HttpClient);
  constructor() {}

  obtenerBeneficiarios(body: BeneficiariosRequest): Observable<BeneficiariosResponse>{
    const url = `${API}/proyectos/beneficiarios`;
    return this.http.post<BeneficiariosResponse>(url, body);
  }
}
