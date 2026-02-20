import { computed, Injectable, signal } from '@angular/core';

export interface User {
  id: string;
  email: string;
  nombre: string;
  apellido: string | null;
  rolId: string;
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly STORAGE_KEY = 'current_user';

  private userSignal = signal<User | null>(this.getStoredUser());

  /** Usuario actual (signal reactivo) */
  readonly user = this.userSignal.asReadonly();

  /** Indica si hay un usuario logueado */
  readonly isLoggedIn = computed(() => !!this.userSignal());

  /** Nombre completo del usuario */
  readonly fullName = computed(() => {
    const user = this.userSignal();
    if (!user) return '';
    return user.apellido ? `${user.nombre} ${user.apellido}` : user.nombre;
  });

  /** Establece el usuario actual y lo persiste en sessionStorage */
  setUser(user: User): void {
    sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    this.userSignal.set(user);
  }

  /** Limpia el usuario actual */
  clearUser(): void {
    sessionStorage.removeItem(this.STORAGE_KEY);
    this.userSignal.set(null);
  }

  /** Recupera el usuario de sessionStorage */
  private getStoredUser(): User | null {
    const stored = sessionStorage.getItem(this.STORAGE_KEY);
    if (!stored) return null;

    try {
      return JSON.parse(stored) as User;
    } catch {
      return null;
    }
  }
}
