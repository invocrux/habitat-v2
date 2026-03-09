import {
  trigger,
  transition,
  style,
  animate,
  query,
  animateChild,
  group,
} from '@angular/animations';

/**
 * Modal backdrop animation - fade in/out
 */
export const backdropAnimation = trigger('backdrop', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('200ms ease-out', style({ opacity: 1 })),
  ]),
  transition(':leave', [
    animate('150ms ease-in', style({ opacity: 0 })),
  ]),
]);

/**
 * Modal content animation - scale and fade
 */
export const modalContentAnimation = trigger('modalContent', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.95)' }),
    animate('200ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
  ]),
  transition(':leave', [
    animate('150ms ease-in', style({ opacity: 0, transform: 'scale(0.95)' })),
  ]),
]);

/**
 * Combined modal animation - use on the container that wraps both backdrop and content
 * This ensures both animate together and Angular waits for :leave to complete
 */
export const modalAnimation = trigger('modal', [
  transition(':enter', [
    group([
      query('@backdrop', animateChild(), { optional: true }),
      query('@modalContent', animateChild(), { optional: true }),
    ]),
  ]),
  transition(':leave', [
    group([
      query('@backdrop', animateChild(), { optional: true }),
      query('@modalContent', animateChild(), { optional: true }),
    ]),
  ]),
]);
