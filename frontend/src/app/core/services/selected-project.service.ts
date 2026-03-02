import { Injectable, signal, computed } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';

export interface SelectedProject {
  id: string;
  nombre: string;
}

@Injectable({
  providedIn: 'root'
})
export class SelectedProjectService {
  // Signal con el proyecto seleccionado
  private readonly _selectedProject = signal<SelectedProject | null>(null);
  
  // Exposición pública (readonly)
  readonly selectedProject = this._selectedProject.asReadonly();
  
  // Observable para suscripciones reactivas
  readonly selectedProject$ = toObservable(this._selectedProject);
  
  // Computed para el ID (conveniencia)
  readonly projectId = computed(() => this._selectedProject()?.id ?? null);

  /**
   * Selecciona un proyecto
   */
  select(project: SelectedProject): void {
    this._selectedProject.set(project);
    // Persistir en localStorage para mantener entre recargas
    localStorage.setItem('selectedProjectId', project.id);
    localStorage.setItem('selectedProjectName', project.nombre);
  }

  /**
   * Limpia la selección
   */
  clear(): void {
    this._selectedProject.set(null);
    localStorage.removeItem('selectedProjectId');
    localStorage.removeItem('selectedProjectName');
  }

  /**
   * Restaura la selección desde localStorage (llamar al iniciar la app)
   */
  restore(): void {
    const id = localStorage.getItem('selectedProjectId');
    const nombre = localStorage.getItem('selectedProjectName');
    
    if (id && nombre) {
      this._selectedProject.set({ id, nombre });
    }
  }

  /**
   * Verifica si hay un proyecto seleccionado
   */
  hasSelection(): boolean {
    return this._selectedProject() !== null;
  }
}
