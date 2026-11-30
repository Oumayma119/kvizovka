import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { BottomNavComponent } from '../components/bottom-nav/bottom-nav.component';
import { sourceNote } from '../game/questions';
import { HistoryService } from '../services/history.service';

@Component({
  selector: 'app-history',
  templateUrl: 'history.page.html',
  imports: [BottomNavComponent, DatePipe, IonButton, IonContent, IonHeader, IonTitle, IonToolbar],
})
export class HistoryPage {
  readonly history = inject(HistoryService);
  readonly describeSource = sourceNote;

  async ionViewWillEnter(): Promise<void> {
    await this.history.initialize();
  }

  async clear(): Promise<void> {
    await this.history.clear();
  }
}
