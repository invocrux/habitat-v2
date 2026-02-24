import {
  Directive,
  ElementRef,
  HostListener,
  input,
  OnDestroy,
  Renderer2,
} from '@angular/core';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

@Directive({
  selector: '[appTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnDestroy {
  /** Texto del tooltip */
  appTooltip = input.required<string>();

  /** Posición del tooltip */
  position = input<TooltipPosition>('top');

  /** Delay antes de mostrar (ms) */
  delay = input<number>(200);

  private tooltipElement: HTMLElement | null = null;
  private arrowElement: HTMLElement | null = null;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private el: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) {}

  @HostListener('mouseenter')
  onMouseEnter(): void {
    this.showTimeout = setTimeout(() => {
      this.show();
    }, this.delay());
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.hide();
  }

  private show(): void {
    if (this.tooltipElement || !this.appTooltip()) return;

    // Crear elemento tooltip
    this.tooltipElement = this.renderer.createElement('div');
    this.renderer.appendChild(
      this.tooltipElement,
      this.renderer.createText(this.appTooltip())
    );

    // Crear flecha
    this.arrowElement = this.renderer.createElement('div');
    this.renderer.appendChild(this.tooltipElement, this.arrowElement);

    // Estilos base del tooltip
    this.renderer.setStyle(this.tooltipElement, 'position', 'fixed');
    this.renderer.setStyle(this.tooltipElement, 'padding', '0.5rem 0.75rem');
    this.renderer.setStyle(this.tooltipElement, 'background-color', '#111827');
    this.renderer.setStyle(this.tooltipElement, 'color', 'white');
    this.renderer.setStyle(this.tooltipElement, 'font-size', '0.75rem');
    this.renderer.setStyle(this.tooltipElement, 'font-weight', '500');
    this.renderer.setStyle(this.tooltipElement, 'border-radius', '0.375rem');
    this.renderer.setStyle(this.tooltipElement, 'white-space', 'nowrap');
    this.renderer.setStyle(this.tooltipElement, 'z-index', '9999');
    this.renderer.setStyle(this.tooltipElement, 'pointer-events', 'none');
    this.renderer.setStyle(
      this.tooltipElement,
      'box-shadow',
      '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)'
    );

    // Estilos base de la flecha
    this.renderer.setStyle(this.arrowElement, 'position', 'absolute');
    this.renderer.setStyle(this.arrowElement, 'border', '5px solid transparent');

    // Aplicar estilos de flecha según posición
    this.setArrowStyles();

    // Estado inicial para animación
    this.renderer.setStyle(this.tooltipElement, 'opacity', '0');
    this.renderer.setStyle(this.tooltipElement, 'visibility', 'hidden');
    this.renderer.setStyle(
      this.tooltipElement,
      'transition',
      'opacity 0.2s ease, visibility 0.2s ease, transform 0.2s ease'
    );

    // Agregar al body
    this.renderer.appendChild(document.body, this.tooltipElement);

    // Posicionar
    this.setPosition();

    // Animar entrada
    requestAnimationFrame(() => {
      if (this.tooltipElement) {
        this.renderer.setStyle(this.tooltipElement, 'opacity', '1');
        this.renderer.setStyle(this.tooltipElement, 'visibility', 'visible');
        this.setFinalTransform();
      }
    });
  }

  private setArrowStyles(): void {
    if (!this.arrowElement) return;

    switch (this.position()) {
      case 'top':
        // Flecha apunta hacia abajo
        this.renderer.setStyle(this.arrowElement, 'top', '100%');
        this.renderer.setStyle(this.arrowElement, 'left', '50%');
        this.renderer.setStyle(this.arrowElement, 'transform', 'translateX(-50%)');
        this.renderer.setStyle(this.arrowElement, 'border-top-color', '#111827');
        break;

      case 'bottom':
        // Flecha apunta hacia arriba
        this.renderer.setStyle(this.arrowElement, 'bottom', '100%');
        this.renderer.setStyle(this.arrowElement, 'left', '50%');
        this.renderer.setStyle(this.arrowElement, 'transform', 'translateX(-50%)');
        this.renderer.setStyle(this.arrowElement, 'border-bottom-color', '#111827');
        break;

      case 'left':
        // Flecha apunta hacia la derecha
        this.renderer.setStyle(this.arrowElement, 'left', '100%');
        this.renderer.setStyle(this.arrowElement, 'top', '50%');
        this.renderer.setStyle(this.arrowElement, 'transform', 'translateY(-50%)');
        this.renderer.setStyle(this.arrowElement, 'border-left-color', '#111827');
        break;

      case 'right':
        // Flecha apunta hacia la izquierda
        this.renderer.setStyle(this.arrowElement, 'right', '100%');
        this.renderer.setStyle(this.arrowElement, 'top', '50%');
        this.renderer.setStyle(this.arrowElement, 'transform', 'translateY(-50%)');
        this.renderer.setStyle(this.arrowElement, 'border-right-color', '#111827');
        break;
    }
  }

  private setPosition(): void {
    if (!this.tooltipElement) return;

    const hostRect = this.el.nativeElement.getBoundingClientRect();
    const tooltipRect = this.tooltipElement.getBoundingClientRect();
    const gap = 10; // 8px gap + 5px arrow

    let top = 0;
    let left = 0;

    switch (this.position()) {
      case 'top':
        top = hostRect.top - tooltipRect.height - gap;
        left = hostRect.left + (hostRect.width - tooltipRect.width) / 2;
        this.renderer.setStyle(this.tooltipElement, 'transform', 'translateY(8px)');
        break;

      case 'bottom':
        top = hostRect.bottom + gap;
        left = hostRect.left + (hostRect.width - tooltipRect.width) / 2;
        this.renderer.setStyle(this.tooltipElement, 'transform', 'translateY(-8px)');
        break;

      case 'left':
        top = hostRect.top + (hostRect.height - tooltipRect.height) / 2;
        left = hostRect.left - tooltipRect.width - gap;
        this.renderer.setStyle(this.tooltipElement, 'transform', 'translateX(8px)');
        break;

      case 'right':
        top = hostRect.top + (hostRect.height - tooltipRect.height) / 2;
        left = hostRect.right + gap;
        this.renderer.setStyle(this.tooltipElement, 'transform', 'translateX(-8px)');
        break;
    }

    // Ajustar si se sale de la pantalla
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (left < 8) left = 8;
    if (left + tooltipRect.width > viewportWidth - 8) {
      left = viewportWidth - tooltipRect.width - 8;
    }
    if (top < 8) top = 8;
    if (top + tooltipRect.height > viewportHeight - 8) {
      top = viewportHeight - tooltipRect.height - 8;
    }

    this.renderer.setStyle(this.tooltipElement, 'top', `${top}px`);
    this.renderer.setStyle(this.tooltipElement, 'left', `${left}px`);
  }

  private setFinalTransform(): void {
    if (!this.tooltipElement) return;
    this.renderer.setStyle(this.tooltipElement, 'transform', 'translate(0, 0)');
  }

  private hide(): void {
    if (this.showTimeout) {
      clearTimeout(this.showTimeout);
      this.showTimeout = null;
    }

    if (this.tooltipElement) {
      this.renderer.setStyle(this.tooltipElement, 'opacity', '0');
      this.renderer.setStyle(this.tooltipElement, 'visibility', 'hidden');

      setTimeout(() => {
        if (this.tooltipElement) {
          this.renderer.removeChild(document.body, this.tooltipElement);
          this.tooltipElement = null;
          this.arrowElement = null;
        }
      }, 200);
    }
  }

  ngOnDestroy(): void {
    this.hide();
  }
}
