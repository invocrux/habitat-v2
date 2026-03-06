import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

@Component({
  selector: 'app-loading-state',
  imports: [CommonModule, LottieComponent],
  templateUrl: './loading-state.component.html',
  styleUrl: './loading-state.component.scss'
})
export class LoadingStateComponent {
  // Inputs configurables
  title = input<string>('Cargando...');
  subtitle = input<string>('Preparando tu espacio de trabajo...');
  animationPath = input<string>('assets/animations/loading-animation.json');
  size = input<'sm' | 'md' | 'lg'>('md');
  
  /** Si es true, el fondo tiene blur y bloquea interacción (overlay mode) */
  overlay = input<boolean>(false);

  // Opciones de Lottie basadas en el path
  lottieOptions = computed<AnimationOptions>(() => ({
    path: this.animationPath(),
    loop: true,
    autoplay: true
  }));

  // Clases de tamaño para el contenedor de Lottie
  sizeClasses = computed(() => {
    const sizes = {
      sm: 'w-32 h-32',
      md: 'w-48 h-48',
      lg: 'w-64 h-64'
    };
    return sizes[this.size()];
  });

  // Clases del contenedor principal
  containerClasses = computed(() => {
    const base = 'absolute inset-0 flex flex-col items-center justify-center';
    const overlayClasses = this.overlay() ? 'backdrop-blur-sm bg-white/50 z-50' : '';
    return `${base} ${overlayClasses}`;
  });
}
