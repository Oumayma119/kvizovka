import { Component } from '@angular/core';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { APP_AUTHORS, APP_COURSE, APP_NAME } from '../app-info';
import { BottomNavComponent } from '../components/bottom-nav/bottom-nav.component';
import { QUESTION_MS, REVEAL_MS } from '../game/game-rules';

@Component({
  selector: 'app-about',
  templateUrl: 'about.page.html',
  imports: [BottomNavComponent, IonContent, IonHeader, IonTitle, IonToolbar],
})
export class AboutPage {
  readonly name = APP_NAME;
  readonly authors = APP_AUTHORS;
  readonly course = APP_COURSE;
  readonly questionSeconds = QUESTION_MS / 1000;
  readonly revealSeconds = REVEAL_MS / 1000;
}
