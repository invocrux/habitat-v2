export interface IColumnMappings {
    excelColumn: string,
    fieldName: string,
    dataType: 'TEXTO' | 'NUMERO' | 'FECHA' | 'BOOLEAN',
    esIdentificador?: boolean,
    definesProcess: boolean,
    processType: 'INICIO' | 'ETAPA' | 'FIN' | null,
    stageNumber: number | null,
    esBasico?: boolean,
    fase?: string | null,
}

export type DuplicateAction = 'MOVER' | 'OMITIR';

export interface ImportarResponse {
    idProyecto: string
}
