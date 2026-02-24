export interface User {
  id: string;
  email: string;
  nombre: string;
  apellido: string | null;
  rolId: string;
  photoUrl: string;
}

export interface ProgressPayload{
  progress: number;
  message: string;
  fase: string;
}
