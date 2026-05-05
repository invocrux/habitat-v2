import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { PreviewTipoCampoDTO, PreviewTipoCampoResponse } from "../../application/dtos/preview-tipo-campo.dto.js";
import { TipoDato } from "../entities/campo-personalizado.entity.js";

/**
 * Compatibility rules per target data type:
 *
 * TEXTO    → all values are compatible (no-op)
 * NUMERO   → compatible if parseable as a finite number
 * FECHA    → compatible if parseable as a valid date
 * BOOLEAN  → compatible if value is one of: true/false/si/sí/no/1/0
 * LIST     → compatible if value is contained in the provided listOptions
 */
function isCompatible(value: string, targetType: TipoDato, listOptions: string[] | null): boolean {
  const v = value.trim();
  if (!v) return true; // empty values are always compatible (no data to lose)

  switch (targetType) {
    case TipoDato.TEXTO:
      return true;
    case TipoDato.NUMERO:
      return !isNaN(Number(v)) && v !== "";
    case TipoDato.FECHA: {
      const d = new Date(v);
      return !isNaN(d.getTime());
    }
    case TipoDato.BOOLEAN: {
      const lower = v.toLowerCase();
      return ["true", "false", "si", "sí", "no", "1", "0"].includes(lower);
    }
    case TipoDato.LIST: {
      if (!listOptions || listOptions.length === 0) return false;
      const lower = v.toLowerCase();
      return listOptions.some((opt) => opt.toLowerCase() === lower);
    }
    default:
      return true;
  }
}

export class PreviewTipoCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoBeneficiarioRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(dto: PreviewTipoCampoDTO): Promise<PreviewTipoCampoResponse> {
    // 1. Verificar proyecto
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) throw new Error("Proyecto no encontrado");

    // 2. Verificar campo
    const campo = await this.campoPersonalizadoRepository.obtenerCampoPorId(dto.campoId);
    if (!campo) throw new Error("Campo no encontrado");
    if (campo.proyectoId !== dto.proyectoId) throw new Error("El campo no pertenece al proyecto especificado");
    if (campo.esIdentificador) throw new Error("No se puede cambiar el tipo del campo identificador");

    // 3. Obtener todos los valores actuales del campo (raw, not normalized)
    const valoresDB = await this.valorCampoBeneficiarioRepository.obtenerValoresRawPorCampo(dto.campoId);

    const totalWithValue = valoresDB.filter((v) => v !== null && v !== "").length;

    const incompatibleSamples: string[] = [];
    let compatibleCount = 0;
    let incompatibleCount = 0;

    for (const v of valoresDB) {
      if (v === null || v === "") continue; // skip empty
      if (isCompatible(v, dto.nextDataType, dto.listOptions)) {
        compatibleCount++;
      } else {
        incompatibleCount++;
        if (incompatibleSamples.length < 5) {
          incompatibleSamples.push(v);
        }
      }
    }

    return {
      currentDataType: campo.tipoDato,
      nextDataType: dto.nextDataType,
      totalWithValue,
      compatibleCount,
      incompatibleCount,
      incompatibleSamples,
      willClearIncompatibleValues: incompatibleCount > 0,
    };
  }

}
