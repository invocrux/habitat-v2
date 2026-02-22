import {
  Component,
  input,
  computed,
  signal,
  HostListener,
  effect,
  DestroyRef,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { PopoverErrorComponent } from '../popover-error/popover-error.component';

export interface SelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-form-select',
  imports: [ReactiveFormsModule, PopoverErrorComponent, NgIcon],
  templateUrl: './form-select.component.html',
  styleUrl: './form-select.component.scss',
  host: {
    '[class.z-50]': 'isOpen()',
    '[class.relative]': 'true',
  },
})
export class FormSelectComponent {
  private readonly destroyRef = inject(DestroyRef);

  // Inputs
  control = input.required<FormControl>();
  label = input<string>('');
  options = input.required<SelectOption[]>();
  placeholder = input<string>('');
  errors = input<Record<string, string>>({});

  // State
  isOpen = signal(false);
  private selectedValue = signal<string>('');

  constructor() {
    // Sync initial value and subscribe to changes
    effect(() => {
      const ctrl = this.control();
      // Set initial value
      this.selectedValue.set(ctrl.value);

      // Subscribe to value changes with cleanup
      ctrl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => {
        this.selectedValue.set(v);
      });
    });
  }

  // Computed
  isInvalid = computed(() => {
    const ctrl = this.control();
    return ctrl.invalid && ctrl.touched;
  });

  selectedLabel = computed(() => {
    const value = this.selectedValue();
    const option = this.options().find((o) => o.value === value);
    return option?.label || '';
  });

  triggerClasses = computed(() => {
    const base =
      'w-full px-4 py-3 rounded-lg border bg-white text-sm text-left outline-none transition-all cursor-pointer flex items-center justify-between gap-2';

    const disabled = this.control().disabled;
    if (disabled) {
      return `${base} border-slate-200 bg-gray-100 cursor-not-allowed text-gray-400`;
    }

    if (this.isInvalid()) {
      return `${base} border-red-500 focus:ring-2 focus:ring-red-500/20`;
    }

    if (this.isOpen()) {
      return `${base} border-primary-500 ring-2 ring-primary-500/20`;
    }

    return `${base} border-slate-300 hover:border-slate-400 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500`;
  });

  // Methods
  toggleDropdown(): void {
    if (this.control().disabled) return;
    this.isOpen.update((v) => !v);
  }

  selectOption(option: SelectOption): void {
    this.selectedValue.set(option.value); // Update local signal immediately
    this.control().setValue(option.value);
    this.control().markAsTouched();
    this.isOpen.set(false);
  }

  isSelected(option: SelectOption): boolean {
    return this.selectedValue() === option.value;
  }

  getOptionClasses(option: SelectOption): string {
    if (this.isSelected(option)) {
      return 'bg-primary-50 text-primary-700 font-medium';
    }
    return 'text-slate-700 hover:bg-slate-50';
  }

  onBlur(): void {
    // Small delay to allow click on option
    setTimeout(() => {
      this.isOpen.set(false);
    }, 150);
  }

  getErrorMessage(): string | null {
    const ctrl = this.control();
    if (!ctrl.errors) return null;

    const errorMap = this.errors();
    const errorKeys = Object.keys(ctrl.errors);

    for (const key of errorKeys) {
      if (errorMap[key]) {
        return errorMap[key];
      }
    }
    return null;
  }

  // Close dropdown when clicking outside
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }
}
