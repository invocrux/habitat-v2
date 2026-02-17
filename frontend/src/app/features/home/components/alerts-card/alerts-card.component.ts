import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideClock } from '@ng-icons/lucide';

interface Alert {
  type: 'critical' | 'warning';
  title: string;
  subtitle: string;
  time: string;
}

@Component({
  selector: 'app-alerts-card',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideCircleAlert, lucideClock })],
  templateUrl: './alerts-card.component.html',
  styleUrl: './alerts-card.component.scss'
})
export class AlertsCardComponent {
  readonly criticalCount = 3;

  readonly alerts: Alert[] = [
    {
      type: 'critical',
      title: 'Retraso en Suministros',
      subtitle: 'Proyecto: Rosa Morales',
      time: 'Hace 12 min'
    },
    {
      type: 'warning',
      title: 'Validación de Planos',
      subtitle: 'Pendiente por: Ing. Gil',
      time: 'Hace 3h'
    }
  ];

  getIcon(type: Alert['type']): string {
    return type === 'critical' ? 'lucideCircleAlert' : 'lucideClock';
  }

  getAlertClasses(type: Alert['type']): string {
    return type === 'critical' 
      ? 'bg-red-50/50 border-red-100' 
      : 'bg-amber-50/50 border-amber-100';
  }

  getIconClasses(type: Alert['type']): string {
    return type === 'critical' ? 'text-red-500' : 'text-amber-500';
  }
}
