import {
  Component,
  ChangeDetectionStrategy,
  input,
  signal,
  computed,
  inject,
  OnDestroy,
  ElementRef,
  DestroyRef,
  effect,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideCheck } from '@ng-icons/lucide';
import {
  Overlay,
  OverlayRef,
  OverlayModule,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { TemplateRef, ViewContainerRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-cell-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NgIcon, OverlayModule],
  viewProviders: [provideIcons({ lucideChevronDown, lucideCheck })],
  templateUrl: './cell-select.component.html',
  styleUrl: './cell-select.component.scss',
})
export class CellSelectComponent implements OnDestroy {
  private readonly overlay = inject(Overlay);
  private readonly elementRef = inject(ElementRef);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly destroyRef = inject(DestroyRef);

  // Inputs
  control = input.required<FormControl>();
  options = input.required<string[]>();

  // Signal local que refleja el valor del FormControl — necesario para que
  // OnPush detecte el cambio cuando setValue() muta el control internamente
  private readonly currentValue = signal<string>('');

  // Template ref for the dropdown panel (portal)
  readonly dropdownPanel = viewChild.required<TemplateRef<unknown>>('dropdownPanel');

  // State
  isOpen = signal(false);
  private overlayRef: OverlayRef | null = null;

  constructor() {
    // Sincronizar currentValue con el FormControl cada vez que cambia el input `control`
    effect(() => {
      const ctrl = this.control();
      // Valor inicial
      this.currentValue.set(ctrl.value ?? '');
      // Suscripción a cambios futuros
      ctrl.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((v) => this.currentValue.set(v ?? ''));
    });
  }

  // Computed
  selectedLabel = computed(() => this.currentValue());

  getOptionClasses(option: string): string {
    return this.currentValue() === option
      ? 'bg-primary-50 text-primary-700 font-medium'
      : 'text-slate-700 hover:bg-slate-50';
  }

  toggleDropdown(): void {
    if (this.isOpen()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  private openDropdown(): void {
    const triggerEl = this.elementRef.nativeElement.querySelector('button');
    if (!triggerEl) return;

    const positions: ConnectedPosition[] = [
      {
        originX: 'start',
        originY: 'bottom',
        overlayX: 'start',
        overlayY: 'top',
        offsetY: 2,
      },
      {
        originX: 'start',
        originY: 'top',
        overlayX: 'start',
        overlayY: 'bottom',
        offsetY: -2,
      },
    ];

    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(triggerEl)
      .withPositions(positions)
      .withPush(false);

    const scrollStrategy = this.overlay.scrollStrategies.reposition();

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      minWidth: triggerEl.offsetWidth,
    });

    const portal = new TemplatePortal(
      this.dropdownPanel(),
      this.viewContainerRef
    );

    this.overlayRef.attach(portal);
    this.overlayRef.backdropClick().subscribe(() => this.closeDropdown());

    this.isOpen.set(true);
  }

  closeDropdown(): void {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
    this.isOpen.set(false);
  }

  selectOption(option: string): void {
    this.control().setValue(option);
    this.control().markAsTouched();
    this.closeDropdown();
  }

  clearOption(): void {
    this.control().setValue('');
    this.control().markAsTouched();
    this.closeDropdown();
  }

  ngOnDestroy(): void {
    this.closeDropdown();
  }
}
