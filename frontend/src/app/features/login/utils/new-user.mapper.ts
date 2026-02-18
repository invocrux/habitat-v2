import { IBodyNewUserRegister, IFormRegisterNewUser } from './interfaces';

export class NewUserRegister {
  static handle(body: IFormRegisterNewUser): IBodyNewUserRegister {
    return {
      nombre: body.nombre,
      segundoNombre: body.segundoNombre || '',
      apellido: body.apellido,
      segundoApellido: body.segundoApellido || '',
      email: body.email,
      password: body.password,
    };
  }
}
