import { trigger, transition, style, animate } from '@angular/animations';

/**
 * Sidebar backdrop animation - fade in/out
 */
export const sidebarBackdropAnimation = trigger('sidebarBackdrop', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('200ms ease-out', style({ opacity: 1 })),
  ]),
  transition(':leave', [
    animate('150ms ease-in', style({ opacity: 0 })),
  ]),
]);

/**
 * Sidebar panel animation - slide in from right
 */
export const sidebarPanelAnimation = trigger('sidebarPanel', [
  transition(':enter', [
    style({ transform: 'translateX(100%)' }),
    animate('300ms ease-out', style({ transform: 'translateX(0)' })),
  ]),
  transition(':leave', [
    animate('200ms ease-in', style({ transform: 'translateX(100%)' })),
  ]),
]);
