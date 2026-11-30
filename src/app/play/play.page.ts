import type { OnDestroy } from '@angular/core';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { AvatarComponent } from '../components/avatar/avatar.component';
import { errorText } from '../game/error-text';
import { buildLeaderboard, pointsForAnswer } from '../game/game-rules';
import { normalizeCode } from '../game/room-code';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { HapticsService } from '../services/haptics.service';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-play',
  templateUrl: 'play.page.html',
  imports: [AvatarComponent, IonContent, IonHeader, IonTitle, IonToolbar],
})
export class PlayPage implements OnDestroy {
  readonly code = input.required<string>();

  readonly rooms = inject(RoomService);
  readonly auth = inject(FirebaseAuthService);
  private readonly router = inject(Router);
  private readonly haptics = inject(HapticsService);

  private readonly pageActive = signal(false);
  readonly now = signal(Date.now());
  readonly sending = signal(false);
  readonly localError = signal('');
  readonly letters = ['A', 'B', 'C', 'D'];

  private timer: ReturnType<typeof setInterval> | null = null;
  private buzzedIndex = -1;

  readonly current = computed(() => {
    const room = this.rooms.room();
    if (!room) {
      return null;
    }
    return room.questions[room.questionIndex] ?? null;
  });

  readonly remainingMs = computed(() => {
    const room = this.rooms.room();
    if (!room || room.status !== 'question') {
      return 0;
    }
    return Math.max(0, room.durationMs - (this.now() - room.questionStartedAt));
  });

  readonly secondsLeft = computed(() => Math.ceil(this.remainingMs() / 1000));

  readonly timerRatio = computed(() => {
    const room = this.rooms.room();
    if (!room || room.durationMs <= 0 || room.status !== 'question') {
      return room?.status === 'question' ? 0 : 1;
    }
    return this.remainingMs() / room.durationMs;
  });

  readonly revealLeft = computed(() => {
    const room = this.rooms.room();
    if (!room || room.status !== 'reveal') {
      return 0;
    }
    return Math.max(0, Math.ceil((room.revealMs - (this.now() - room.revealStartedAt)) / 1000));
  });

  readonly myAnswer = computed(() => {
    const room = this.rooms.room();
    const uid = this.auth.userId();
    if (!room || !uid) {
      return null;
    }
    return (
      this.rooms.answers().find((answer) => answer.playerId === uid && answer.questionIndex === room.questionIndex) ??
      null
    );
  });

  readonly canAnswer = computed(
    () => this.rooms.room()?.status === 'question' && this.myAnswer() === null && !this.sending(),
  );

  readonly answerCount = computed(() => {
    const room = this.rooms.room();
    if (!room) {
      return 0;
    }
    return this.rooms.answers().filter((answer) => answer.questionIndex === room.questionIndex).length;
  });

  readonly myPoints = computed(() => {
    const room = this.rooms.room();
    const answer = this.myAnswer();
    if (!room || room.status !== 'reveal' || !answer || room.correctIndex === null) {
      return null;
    }
    return pointsForAnswer(answer.choiceIndex === room.correctIndex, answer.elapsedMs, room.durationMs);
  });

  readonly rows = computed(() => buildLeaderboard(this.rooms.players(), this.rooms.answers(), this.rooms.room()));

  constructor() {
    effect(() => {
      if (!this.pageActive()) {
        return;
      }
      const room = this.rooms.room();
      if (!room) {
        return;
      }
      if (room.status === 'finished') {
        void this.router.navigate(['/results', room.code], { replaceUrl: true });
      }
    });

    effect(() => {
      if (!this.pageActive()) {
        return;
      }
      const room = this.rooms.room();
      const answer = this.myAnswer();
      if (!room || room.status !== 'reveal' || !answer || room.correctIndex === null) {
        return;
      }
      if (answer.choiceIndex === room.correctIndex || this.buzzedIndex === room.questionIndex) {
        return;
      }
      this.buzzedIndex = room.questionIndex;
      void this.haptics.wrong();
    });
  }

  ngOnDestroy(): void {
    this.stopClock();
  }

  ionViewDidEnter(): void {
    this.pageActive.set(true);
    this.startClock();
  }

  ionViewWillLeave(): void {
    this.pageActive.set(false);
    this.stopClock();
  }

  async ionViewWillEnter(): Promise<void> {
    const code = normalizeCode(this.code());
    try {
      await this.rooms.connect(code);
    } catch (error) {
      console.error(error);
      this.localError.set(errorText(error, 'The game could not be opened.'));
    }
  }

  async choose(index: number): Promise<void> {
    if (!this.canAnswer()) {
      return;
    }

    this.sending.set(true);
    this.localError.set('');
    try {
      await this.rooms.submitAnswer(index, this.now());
    } catch (error) {
      console.error(error);
      this.localError.set(errorText(error, 'The answer could not be sent.'));
    } finally {
      this.sending.set(false);
    }
  }

  private startClock(): void {
    this.stopClock();
    this.timer = setInterval(() => {
      const now = Date.now();
      this.now.set(now);
      void this.rooms.advance(now);
    }, 100);
  }

  private stopClock(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
