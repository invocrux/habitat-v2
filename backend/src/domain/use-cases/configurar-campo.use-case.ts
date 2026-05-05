import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { ConfigurarCampoDTO, ConfigurarCampoResponse } from "../../application/dtos/configurar-campo.dto.js";
import { TipoDato } from "../entities/campo-personalizado.entity.js";

/**
 * Returns the set of compatible string values (raw, case-insensitive)
 * for a given target data type. Used to decide which values to keep.
 * For TEXTO/NUMERO/FECHA/BOOLEAN the set can be derived from existing values.
 * For LIST the options list IS the set.
 */
function buildCompatibleSet(
  rawValues: (string | null)[],
  targetType: TipoDato,
  listOptions: string[] | null,
): string[] {
  const compatible: string[] = [];

  for (const v of rawValues) {
    if (v === null || v.trim() === "") continue;
    const vt = v.trim();

    let compat = false;
    switch (targetType) {
      case TipoDato.TEXTO:
        compat = true;
        break;
      case TipoDato.NUMERO:
        compat = !isNaN(Number(vt)) && vt !== "";
        break;
      case TipoDato.FECHA: {
        const d = new Date(vt);
        compat = !isNaN(d.getTime());
        break;
      }
      case TipoDato.BOOLEAN: {
        const lower = vt.toLowerCase();
        compat = ["true", "false", "si", "sí", "no", "1", "0"].includes(lower);
        break;
      }
      case TipoDato.LIST: {
        if (!listOptions || listOptions.length === 0) { compat = false; break; }
        const lower = vt.toLowerCase();
        compat = listOptions.some((opt) => opt.toLowerCase() === lower);
        break;
      }
    }

    if (compat) {
      compatible.push(vt);
    }
  }

  return compatible;
}

export class ConfigurarCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoBeneficiarioRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(dto: ConfigurarCampoDTO): Promise<ConfigurarCampoResponse> {
    // 1. Verificar proyecto
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) throw new Error("Proyecto no encontrado");

    // 2. Verificar campo
    const campo = await this.campoPersonalizadoRepository.obtenerCampoPorId(dto.campoId);
    if (!campo) throw new Error("Campo no encontrado");
    if (campo.proyectoId !== dto.proyectoId) throw new Error("El campo no pertenece al proyecto especificado");
    if (campo.esIdentificador) throw new Error("No se puede editar el campo identificador en v1");

    // 3. Validar unicidad de fieldName si cambia
    const nombreNormalizado = dto.fieldName.trim();
    if (nombreNormalizado.toLowerCase() !== campo.nombre.toLowerCase().trim()) {
      const campoExistente = await this.campoPersonalizadoRepository.obtenerCampoPorNombre(
        dto.proyectoId,
        nombreNormalizado,
      );
      if (campoExistente && campoExistente.id !== dto.campoId) {
        throw new Error("Ya existe un campo con ese nombre");
      }
    }

    const tipoAnterior = campo.tipoDato;
    const tipoCambia = tipoAnterior !== dto.dataType;

    let clearedCount = 0;

    // 4. Si el tipo cambia y el usuario confirmó la limpieza, ejecutar limpieza
    if (tipoCambia && dto.clearIncompatibleValues) {
      const rawValues = await this.valorCampoBeneficiarioRepository.obtenerValoresRawPorCampo(dto.campoId);
      const compatibleValues = buildCompatibleSet(rawValues, dto.dataType, dto.listOptions);
      clearedCount = await this.valorCampoBeneficiarioRepository.limpiarValoresIncompatibles(
        dto.campoId,
        compatibleValues,
      );
    }

    // 5. Determinar opciones finales:
    //    - Si el nuevo tipo es LIST: usar dto.listOptions
    //    - Si el tipo anterior era LIST y el nuevo NO es LIST: limpiar opciones
    //    - Si el tipo no era LIST ni es LIST: preservar las opciones existentes (no tocar)
    let opcionesFinal: string[] | undefined = undefined;
    if (dto.dataType === TipoDato.LIST) {
      opcionesFinal = dto.listOptions ?? [];
    } else if (tipoAnterior === TipoDato.LIST) {
      opcionesFinal = []; // clean stale options
    }

    // 6. Actualizar campo — extender actualizarCampo con tipoDato
    await this.campoPersonalizadoRepository.actualizarCampoConTipo(dto.campoId, {
      nombre: nombreNormalizado,
      tipoDato: dto.dataType,
      ...(opcionesFinal !== undefined && { opciones: opcionesFinal }),
    });

    return {
      id: dto.campoId,
      fieldName: nombreNormalizado,
      dataType: dto.dataType,
      clearedCount,
    };
  }
}
