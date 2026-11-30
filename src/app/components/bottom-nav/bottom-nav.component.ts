import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { homeOutline, informationCircleOutline, timeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-bottom-nav',
  templateUrl: 'bottom-nav.component.html',
  styleUrls: ['bottom-nav.component.scss'],
  imports: [IonIcon, RouterLink, RouterLinkActive],
})
export class BottomNavComponent {
  constructor() {
    addIcons({ homeOutline, informationCircleOutline, timeOutline });
  }
}
