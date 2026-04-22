import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";

export interface ValoresIdentificadorResponse {
  identifierFieldName: string | null;
  values: Array<{ value: string; fase: string }>;
}

export class ObtenerValoresIdentificadorUseCase {
  constructor(
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(proyectoId: string): Promise<ValoresIdentificadorResponse> {
    const campo = await this.campoPersonalizadoRepository.obtenerCampoIdentificador(proyectoId);

    if (!campo) {
      return { identifierFieldName: null, values: [] };
    }

    const values = await this.valorCampoRepository.obtenerValoresConFasePorCampo(campo.id);

    return {
      identifierFieldName: campo.nombre,
      values,
    };
  }
}
