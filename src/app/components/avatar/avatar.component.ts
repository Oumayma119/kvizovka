import { Component, computed, input } from '@angular/core';

import { colorForName } from '../../game/avatar';

@Component({
  selector: 'app-avatar',
  templateUrl: 'avatar.component.html',
  styleUrls: ['avatar.component.scss'],
})
export class AvatarComponent {
  readonly name = input('');
  readonly image = input('');
  readonly size = input<'md' | 'sm'>('md');

  readonly initial = computed(() => {
    const letter = this.name().trim().charAt(0);
    return letter ? letter.toUpperCase() : '?';
  });

  readonly color = computed(() => colorForName(this.name() || '?'));
}
