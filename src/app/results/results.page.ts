import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { AvatarComponent } from '../components/avatar/avatar.component';
import { errorText } from '../game/error-text';
import { buildLeaderboard } from '../game/game-rules';
import { sourceNote } from '../game/questions';
import { normalizeCode } from '../game/room-code';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { HistoryService } from '../services/history.service';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-results',
  templateUrl: 'results.page.html',
  imports: [AvatarComponent, IonButton, IonContent, IonHeader, IonTitle, IonToolbar],
})
export class ResultsPage {
  readonly code = input.required<string>();

  readonly rooms = inject(RoomService);
  readonly auth = inject(FirebaseAuthService);
  private readonly history = inject(HistoryService);
  private readonly router = inject(Router);

  readonly localError = signal('');
  readonly describeSource = sourceNote;
  private saving = false;

  readonly rows = computed(() => buildLeaderboard(this.rooms.players(), this.rooms.answers(), this.rooms.room()));

  readonly winner = computed(() => this.rows()[0] ?? null);

  constructor() {
    effect(() => {
      const room = this.rooms.room();
      if (!room || room.status !== 'finished' || this.rows().length === 0) {
        return;
      }
      void this.rememberScore();
    });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      await this.rooms.connect(normalizeCode(this.code()));
    } catch (error) {
      console.error(error);
      this.localError.set(errorText(error, 'Results could not be opened.'));
    }
  }

  async goHome(): Promise<void> {
    this.rooms.disconnect();
    await this.router.navigate(['/home']);
  }

  private async rememberScore(): Promise<void> {
    if (this.saving) {
      return;
    }

    const room = this.rooms.room();
    const uid = this.auth.userId();
    const mine = this.rows().find((row) => row.playerId === uid);
    if (!room || !mine) {
      return;
    }

    this.saving = true;
    try {
      await this.history.add({
        id: `${room.code}-${room.createdAt}`,
        code: room.code,
        score: mine.score,
        correctCount: mine.correctCount,
        questionCount: room.questions.length,
        playedAt: new Date().toISOString(),
        source: room.questionSource,
      });
    } catch (error) {
      this.saving = false;
      console.error(error);
    }
  }
}
