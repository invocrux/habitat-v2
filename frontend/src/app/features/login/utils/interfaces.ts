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
  usuario: {
    id: string;
    email: string;
    nombre: string;
    apellido: string | null;
    rolId: string;
    photoUrl: string;
  };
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



