import { Injectable, signal, computed } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  callback: () => void;
}

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  dismissible?: boolean;
  action?: ToastAction;
  createdAt: number;
  isExiting?: boolean;
}

export interface ToastOptions {
  title?: string;
  message?: string;
  duration?: number;
  dismissible?: boolean;
  action?: ToastAction;
}

const DEFAULT_DURATION = 5000;

const DEFAULT_MESSAGES: Record<ToastType, { title: string; message: string }> = {
  success: {
    title: 'Operación exitosa',
    message: 'El registro se guardó correctamente',
  },
  error: {
    title: 'Error',
    message: 'Ocurrió un error al procesar la solicitud',
  },
  warning: {
    title: 'Atención',
    message: 'Hay una situación que requiere tu atención',
  },
  info: {
    title: 'Información',
    message: 'Hay información nueva disponible',
  },
};

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toastsSignal = signal<Toast[]>([]);

  readonly toasts = computed(() => this.toastsSignal());

  private generateId(): string {
    return `toast-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  private addToast(type: ToastType, options: ToastOptions = {}): string {
    const id = this.generateId();
    const defaults = DEFAULT_MESSAGES[type];
    const duration = options.duration ?? DEFAULT_DURATION;

    const toast: Toast = {
      id,
      type,
      title: options.title ?? defaults.title,
      message: options.message ?? defaults.message,
      duration,
      dismissible: options.dismissible ?? true,
      action: options.action,
      createdAt: Date.now(),
      isExiting: false,
    };

    this.toastsSignal.update((toasts) => [...toasts, toast]);

    if (duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }

    return id;
  }

  success(options: ToastOptions = {}): string {
    return this.addToast('success', options);
  }

  error(options: ToastOptions = {}): string {
    return this.addToast('error', {
      ...options,
      duration: options.duration ?? 0, // errors persist by default
    });
  }

  warning(options: ToastOptions = {}): string {
    return this.addToast('warning', options);
  }

  info(options: ToastOptions = {}): string {
    return this.addToast('info', options);
  }

  dismiss(id: string): void {
    // First mark as exiting for animation
    this.toastsSignal.update((toasts) =>
      toasts.map((t) => (t.id === id ? { ...t, isExiting: true } : t))
    );

    // Remove after animation completes
    setTimeout(() => {
      this.toastsSignal.update((toasts) => toasts.filter((t) => t.id !== id));
    }, 300); // matches slide-out animation duration
  }

  dismissAll(): void {
    const currentToasts = this.toastsSignal();
    currentToasts.forEach((toast) => this.dismiss(toast.id));
  }
}
