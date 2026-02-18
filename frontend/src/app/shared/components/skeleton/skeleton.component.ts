import { Component, input, computed } from '@angular/core';

type SkeletonType = 'text' | 'card' | 'table' | 'avatar' | 'button';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  templateUrl: './skeleton.component.html',
  styleUrl: './skeleton.component.scss',
})
export class SkeletonComponent {
  type = input<SkeletonType>('text');
  rows = input<number>(3);
  showAvatar = input<boolean>(false);

  readonly rowsArray = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
