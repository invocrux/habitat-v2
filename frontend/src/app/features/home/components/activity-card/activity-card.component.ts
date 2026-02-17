import { Component } from '@angular/core';
import { NgClass } from '@angular/common';

interface ActivityItem {
  color: 'orange' | 'emerald' | 'blue';
  title: string;
  timestamp: string;
}

@Component({
  selector: 'app-activity-card',
  imports: [NgClass],
  templateUrl: './activity-card.component.html',
  styleUrl: './activity-card.component.scss'
})
export class ActivityCardComponent {
  readonly activities: ActivityItem[] = [
    {
      color: 'orange',
      title: 'Nueva solicitud recibida',
      timestamp: '14:20 PM • Carlos Ruiz'
    },
    {
      color: 'emerald',
      title: 'Factura #F-2024 aprobada',
      timestamp: '11:05 AM • Antonio Solís'
    },
    {
      color: 'blue',
      title: 'Cambio de fase: Ejecución',
      timestamp: 'Ayer 16:45 • Jorge M.'
    }
  ];

  getBorderColorClass(color: ActivityItem['color']): string {
    const colorMap = {
      orange: 'border-primary-500',
      emerald: 'border-emerald-500',
      blue: 'border-blue-500'
    };
    return colorMap[color];
  }
}
