import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ImportarExcel, ListarProyectos } from '../utils';
import { environment } from '../../../../environments/environment';
const API = environment.CONNECTIOS[0].API;

@Injectable({
  providedIn: 'root',
})
export class ProyectoService {
  private readonly http = inject(HttpClient);
  constructor() {}

  listarProyectos(): Observable<ListarProyectos[]> {
    const url = `${API}/proyectos`;
    return this.http.get<ListarProyectos[]>(url);
  }

  importarExcel(body: ImportarExcel): Observable<{ idProyecto: string }> {
    const url = `${API}/proyectos/importar`;
    return this.http.post<{ idProyecto: string }>(url, body);
  }
}
