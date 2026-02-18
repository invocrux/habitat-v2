export interface IBodyLogin {
  email: string;
  password: string;
}

export interface IBodyNewUserRegister {
  nombre: string;
  segundoNombre: string;
  apellido: string;
  segundoApellido: string;
  email: string;
  password: string;
}

export interface IUploadPassword {
  nuevaContrasena: string;
}

export interface IResponseLogin {
  token: string;
}

export interface IFormRegisterNewUser {
  nombre: string;
  segundoNombre: string | null;
  apellido: string;
  segundoApellido: string | null;
  email: string;
  password: string;
  confirmPassword: string;
}
