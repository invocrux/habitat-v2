import { randomUUID } from "crypto";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { DuplicarProyectoDTO } from "../../application/dtos/duplicar-proyecto.dto.js";
import { Proyecto, EstadoProyecto } from "../entities/proyecto.entity.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";
import { Beneficiario } from "../entities/beneficiario.entity.js";
import { ValorCampoBeneficiario } from "../entities/valor-campo-beneficiario.entity.js";

export class DuplicarProyectoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoRepository: ICampoPersonalizadoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly valorRepository: IValorCampoBeneficiarioRepository,
  ) {}

  async ejecutar(dto: DuplicarProyectoDTO, usuarioId: string): Promise<{ idProyecto: string }> {
    // 1. Verificar que el proyecto original existe
    const proyectoOriginal = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyectoOriginal) {
      throw new Error("El proyecto a duplicar no existe");
    }

    // 2. Crear nuevo proyecto
    const nuevoProyectoId = randomUUID();
    const nuevoNombre = dto.nuevoNombre || `${proyectoOriginal.nombre} (copia)`;
    
    const nuevoProyecto = new Proyecto({
      id: nuevoProyectoId,
      nombre: nuevoNombre,
      estado: EstadoProyecto.FORMULACION, // Siempre inicia en FORMULACION
      totalBeneficiarios: proyectoOriginal.totalBeneficiarios,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    await this.proyectoRepository.crearProyecto(nuevoProyecto);

    // 3. Obtener y duplicar campos personalizados
    const camposOriginales = await this.campoRepository.obtenerCamposPorProyecto(dto.proyectoId);
    
    // Mapeo de ID original -> ID nuevo (para referenciar en valores)
    const campoIdMap = new Map<string, string>();
    
    const nuevosCampos = camposOriginales.map((campo) => {
      const nuevoId = randomUUID();
      campoIdMap.set(campo.id, nuevoId);
      
      return new CampoPersonalizado({
        id: nuevoId,
        proyectoId: nuevoProyectoId,
        fase: campo.fase,
        nombre: campo.nombre,
        tipoDato: campo.tipoDato,
        opciones: campo.opciones,
        esBasico: campo.esBasico,
        esIdentificador: campo.esIdentificador,
        defineProceso: campo.defineProceso,
        tipoProceso: campo.tipoProceso,
        numeroEtapa: campo.numeroEtapa,
        orden: campo.orden,
        seccion: campo.seccion,
        creadoBy: usuarioId,
        fechaCreacion: new Date(),
        faseConfigurada: campo.faseConfigurada,
      });
    });

    if (nuevosCampos.length > 0) {
      await this.campoRepository.crearMuchosCampos(nuevosCampos);
    }

    // 4. Obtener y duplicar beneficiarios
    const beneficiariosOriginales = await this.beneficiarioRepository.obtenerBeneficiariosPorIdProyecto(dto.proyectoId);
    
    // Mapeo de ID original -> ID nuevo (para referenciar en valores)
    const beneficiarioIdMap = new Map<string, string>();
    
    const nuevosBeneficiarios = beneficiariosOriginales.map((beneficiario) => {
      const nuevoId = randomUUID();
      beneficiarioIdMap.set(beneficiario.id, nuevoId);
      
      return new Beneficiario({
        id: nuevoId,
        proyectoId: nuevoProyectoId,
        fase: beneficiario.fase,
        modificadoBy: usuarioId,
        fechaCreacion: new Date(),
        fechaActualizacion: new Date(),
      });
    });

    if (nuevosBeneficiarios.length > 0) {
      await this.beneficiarioRepository.crearMuchosBeneficiarios(nuevosBeneficiarios);
    }

    // 5. Obtener y duplicar valores
    const valoresOriginales = await this.valorRepository.obtenerValoresPorProyecto(dto.proyectoId);
    
    const nuevosValores = valoresOriginales.map((valor) => {
      const nuevoCampoId = campoIdMap.get(valor.campoId);
      const nuevoBeneficiarioId = beneficiarioIdMap.get(valor.beneficiarioId);
      
      if (!nuevoCampoId || !nuevoBeneficiarioId) {
        throw new Error("Error al mapear IDs durante la duplicación");
      }
      
      return new ValorCampoBeneficiario({
        id: randomUUID(),
        campoId: nuevoCampoId,
        beneficiarioId: nuevoBeneficiarioId,
        valor: valor.valor,
        modificadoBy: usuarioId,
        fechaCreacion: new Date(),
        fechaActualizacion: new Date(),
      });
    });

    if (nuevosValores.length > 0) {
      await this.valorRepository.crearMuchosValores(nuevosValores);
    }

    return { idProyecto: nuevoProyectoId };
  }
}
