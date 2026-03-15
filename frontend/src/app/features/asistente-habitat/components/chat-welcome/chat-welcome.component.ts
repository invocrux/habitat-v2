import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

interface Idea {
  icon: string;
  text: string;
  description: string;
}

@Component({
  selector: 'app-chat-welcome',
  imports: [NgIcon, LottieComponent],
  templateUrl: './chat-welcome.component.html',
  styleUrl: './chat-welcome.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatWelcomeComponent {
  ideaClicked = output<string>();

  lottieOptions: AnimationOptions = {
    path: 'assets/animations/animation-ia.json',
  };

  readonly ideas: Idea[] = [
    { 
      icon: 'lucideLayoutList', 
      text: 'Listar proyectos activos',
      description: 'Ver todos los proyectos disponibles'
    },
    { 
      icon: 'lucideSearch', 
      text: 'Buscar un beneficiario',
      description: 'Buscar por nombre o cédula'
    },
    { 
      icon: 'lucidePencil', 
      text: 'Actualizar datos',
      description: 'Modificar información de beneficiarios'
    },
  ];

  onIdeaClick(idea: string): void {
    this.ideaClicked.emit(idea);
  }
}
