import { Injectable, signal, TemplateRef } from '@angular/core';

export interface HeaderConfig {
  title: string;
  subtitle?: string;
  actions?: TemplateRef<unknown>;
}

@Injectable({
  providedIn: 'root'
})
export class HeaderService {
  private readonly _title = signal('Inicio');
  private readonly _subtitle = signal<string | undefined>(undefined);
  private readonly _actions = signal<TemplateRef<unknown> | undefined>(undefined);

  // Exposed as readonly
  readonly title = this._title.asReadonly();
  readonly subtitle = this._subtitle.asReadonly();
  readonly actions = this._actions.asReadonly();

  /**
   * Set header configuration
   */
  set(config: HeaderConfig): void {
    this._title.set(config.title);
    this._subtitle.set(config.subtitle);
    this._actions.set(config.actions);
  }

  /**
   * Reset header to defaults (useful on navigation)
   */
  reset(): void {
    this._title.set('Inicio');
    this._subtitle.set(undefined);
    this._actions.set(undefined);
  }
}
