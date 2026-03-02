export type FaseType = 'FORMULACION' | 'EJECUCION' | 'FACTURACION' | 'RECHAZADO';

export interface FaseConfig {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

export const FASE_CONFIG: Record<FaseType, FaseConfig> = {
  FORMULACION: {
    title: 'Formulación',
    subtitle: 'Beneficiarios en etapa de formulación y documentación inicial.',
    icon: 'lucidePencilRuler',
    color: 'primary'
  },
  EJECUCION: {
    title: 'Ejecución',
    subtitle: 'Beneficiarios con obras en proceso de construcción.',
    icon: 'lucideHardHat',
    color: 'blue'
  },
  FACTURACION: {
    title: 'Facturación',
    subtitle: 'Beneficiarios en proceso de facturación y cierre.',
    icon: 'lucideReceipt',
    color: 'emerald'
  },
  RECHAZADO: {
    title: 'Rechazados',
    subtitle: 'Beneficiarios rechazados o con documentación inválida.',
    icon: 'lucideBan',
    color: 'red'
  }
};
