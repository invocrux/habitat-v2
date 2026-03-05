import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { BeneficiariosRequest, BeneficiariosResponse } from '../utils/interface';

const API = environment.CONNECTIOS[0].API;

export interface EditarPilaRequest {
  proyectoId: string;
  cedulas: string[];
  columna: string;
  valor: string;
}

export interface EditarPilaResponse {
  modified: number;
  notFound: string[];
}

export interface AgregarCampoRequest {
  fase: string;
  fieldName: string;
  dataType: string;
  defaultValue: string | null;
  definesProcess: boolean;
  processType: string | null;
  stageNumber: number | null;
}

export interface AgregarCampoResponse {
  id: string;
  fieldName: string;
}

@Injectable({
  providedIn: 'root',
})
export class FasesService {
  private readonly http = inject(HttpClient);

  obtenerBeneficiarios(body: BeneficiariosRequest): Observable<BeneficiariosResponse> {
    const url = `${API}/proyectos/beneficiarios`;
    return this.http.post<BeneficiariosResponse>(url, body);
  }

  editarPila(body: EditarPilaRequest): Observable<EditarPilaResponse> {
    const url = `${API}/proyectos/beneficiarios/bulk-edit`;
    return this.http.put<EditarPilaResponse>(url, body);
  }

  agregarCampo(proyectoId: string, body: AgregarCampoRequest): Observable<AgregarCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos`;
    return this.http.post<AgregarCampoResponse>(url, body);
  }
}
