import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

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

  readonly ideas = [
    { icon: 'lucideFileText', text: 'Listar todos los Proyectos Activos' },
    { icon: 'lucideListChecks', text: 'Trabajar sobre el ultimo proyecto agregado' },
  ];

  onIdeaClick(idea: string): void {
    this.ideaClicked.emit(idea);
  }
}
