import { Component } from '@angular/core';
import { MetricCardComponent, TableComponent, TableHeader, TableRow } from '../../../../shared/components';

interface Metric {
  label: string;
  value: number;
  badge: {
    text: string;
    className: string;
  };
}

@Component({
  selector: 'app-home',
  imports: [MetricCardComponent, TableComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  metrics: Metric[] = [
    {
      label: 'Total Projects',
      value: 124,
      badge: { text: '+12%', className: 'text-emerald-600 bg-emerald-50' }
    },
    {
      label: 'En Formulación',
      value: 42,
      badge: { text: '34%', className: 'text-slate-400 bg-slate-50' }
    },
    {
      label: 'En Ejecución',
      value: 56,
      badge: { text: 'Active', className: 'text-orange-600 bg-orange-50' }
    },
    {
      label: 'En Facturación',
      value: 26,
      badge: { text: 'Pending', className: 'text-blue-600 bg-blue-50' }
    },
    {
      label: 'Atrasados',
      value: 8,
      badge: { text: 'Critical', className: 'text-red-600 bg-red-50' }
    }
  ];

  tableHeaders: TableHeader[] = [
    { key: 'beneficiario', label: 'Beneficiario', width: '180px' },
    { key: 'proyecto', label: 'Proyecto', width: '200px' },
    { key: 'fase', label: 'Fase', width: '130px' },
    { key: 'avance', label: '% Avance', width: '120px' },
    { key: 'responsable', label: 'Responsable', width: '160px' },
    { key: 'estado', label: 'Estado', width: '130px' }
  ];

  tableRows: TableRow[] = [
    {
      beneficiario: 'Jorge Martínez',
      proyecto: 'Refacción Cocina',
      fase: 'Ejecución',
      avance: '65%',
      responsable: 'Arq. Elena Rosas',
      estado: 'En Revisión'
    },
    {
      beneficiario: 'Lucía Pineda',
      proyecto: 'Ampliación Dormitorio',
      fase: 'Formulación',
      avance: '20%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Pendiente'
    },
    {
      beneficiario: 'Antonio Solís',
      proyecto: 'Sustitución Techos',
      fase: 'Facturación',
      avance: '100%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Aprobado'
    },
    {
      beneficiario: 'Rosa Morales',
      proyecto: 'Mejora Fachada',
      fase: 'Ejecución',
      avance: '45%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión'
    },
    {
      beneficiario: 'Carlos Ruiz',
      proyecto: 'Reparación Estructura',
      fase: 'Formulación',
      avance: '10%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Pendiente'
    },
    {
      beneficiario: 'María García',
      proyecto: 'Ampliación Sala',
      fase: 'Ejecución',
      avance: '55%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión'
    },
    {
      beneficiario: 'Juan López',
      proyecto: 'Cambio de Piso',
      fase: 'Facturación',
      avance: '90%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Pendiente'
    },
    {
      beneficiario: 'Patricia Núñez',
      proyecto: 'Cierre Terraza',
      fase: 'Ejecución',
      avance: '75%',
      responsable: 'Ing. Roberto Gil',
      estado: 'En Revisión'
    },
    {
      beneficiario: 'Fernando Díaz',
      proyecto: 'Reforma Baño',
      fase: 'Formulación',
      avance: '30%',
      responsable: 'Arq. Elena Rosas',
      estado: 'Aprobado'
    },
    {
      beneficiario: 'Sofía Ramírez',
      proyecto: 'Impermeabilización',
      fase: 'Ejecución',
      avance: '60%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Pendiente'
    },
    {
      beneficiario: 'Diego Ortiz',
      proyecto: 'Instalación Cocina',
      fase: 'Facturación',
      avance: '100%',
      responsable: 'Arq. Elena Rosas',
      estado: 'En Revisión'
    },
    {
      beneficiario: 'Laura Méndez',
      proyecto: 'Arreglo Cubierta',
      fase: 'Formulación',
      avance: '15%',
      responsable: 'Ing. Roberto Gil',
      estado: 'Aprobado'
    }
  ];
}
