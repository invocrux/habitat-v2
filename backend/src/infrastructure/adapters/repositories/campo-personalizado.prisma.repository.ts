import { PrismaClient } from "@prisma/client";
import { FaseBeneficiario } from "../../../domain/entities/beneficiario.entity";
import { CampoPersonalizado } from "../../../domain/entities/campo-personalizado.entity";
import { ICampoPersonalizadoRepository } from "../../../domain/ports/repositories/campo-personalizado.repository.port";

export class CampoPersonalizadoPrismaReposity implements ICampoPersonalizadoRepository{
    constructor(private readonly prisma: PrismaClient){}

    async crearCampo(campo: CampoPersonalizado): Promise<CampoPersonalizado> {
        // const campoDB = await this.prisma.campoPersonalizado.create({
        //     data: {
        //         id: campo.id,
                
        //     }
        // })
        throw new Error("Method not implemented.");

    }
    crearMuchosCampos(campos: CampoPersonalizado[]): Promise<CampoPersonalizado[]> {
        throw new Error("Method not implemented.");
    }
    obtenerCampoPorId(id: string): Promise<CampoPersonalizado | null> {
        throw new Error("Method not implemented.");
    }
    obtenerCamposPorProyecto(proyectoId: string): Promise<CampoPersonalizado[]> {
        throw new Error("Method not implemented.");
    }
    obtenerBasicosPorProyecto(proyectoId: string): Promise<CampoPersonalizado[]> {
        throw new Error("Method not implemented.");
    }
    obtenerCamposPorProyectoYFase(proyectoId: string, fase: FaseBeneficiario): Promise<CampoPersonalizado[]> {
        throw new Error("Method not implemented.");
    }
   

}