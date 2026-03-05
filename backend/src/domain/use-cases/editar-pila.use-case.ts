import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { EditarPilaDTO, EditarPilaResponse } from "../../application/dtos/editar-pila.dto.js";

export class EditarPilaUseCase {
  constructor(
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(dto: EditarPilaDTO, usuarioId: string): Promise<EditarPilaResponse> {
    // 1. Obtener el campo identificador del proyecto
    const campoIdentificador = await this.campoPersonalizadoRepository.obtenerCampoIdentificador(
      dto.proyectoId,
    );

    if (!campoIdentificador) {
      throw new Error(
        "El proyecto no tiene un campo identificador definido. " +
        "Configure un campo como identificador único antes de editar en pila."
      );
    }

    // 2. Obtener el campo a modificar por nombre
    const campoAModificar = await this.campoPersonalizadoRepository.obtenerCampoPorNombre(
      dto.proyectoId,
      dto.columna,
    );

    if (!campoAModificar) {
      throw new Error(`No se encontró el campo "${dto.columna}" en el proyecto`);
    }

    // 3. Buscar beneficiarios por el valor del identificador
    // El mapa retorna: valorIdentificador (normalizado) -> beneficiarioId
    const mapaIdentificadores = await this.valorCampoRepository.obtenerBeneficiarioIdsPorValoresCampo(
      campoIdentificador.id,
      dto.cedulas,
    );

    // 4. Determinar cuáles cédulas se encontraron y cuáles no
    const encontrados: string[] = [];
    const noEncontrados: string[] = [];

    for (const cedula of dto.cedulas) {
      const cedulaNormalizada = cedula.toLowerCase().trim();
      if (mapaIdentificadores.has(cedulaNormalizada)) {
        encontrados.push(mapaIdentificadores.get(cedulaNormalizada)!);
      } else {
        noEncontrados.push(cedula);
      }
    }

    // 5. Si no se encontró ninguno, retornar sin modificar
    if (encontrados.length === 0) {
      return {
        modified: 0,
        notFound: noEncontrados,
      };
    }

    // 6. Actualizar o crear los valores para el campo destino
    const modificados = await this.valorCampoRepository.upsertValoresPorCampoYBeneficiarios(
      campoAModificar.id,
      encontrados,
      dto.valor,
      usuarioId,
    );

    return {
      modified: modificados,
      notFound: noEncontrados,
    };
  }
}
