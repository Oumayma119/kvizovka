import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { AvatarComponent } from '../components/avatar/avatar.component';
import { errorText } from '../game/error-text';
import { sourceNote } from '../game/questions';
import { normalizeCode } from '../game/room-code';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-lobby',
  templateUrl: 'lobby.page.html',
  imports: [
    AvatarComponent,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class LobbyPage {
  readonly code = input.required<string>();

  readonly rooms = inject(RoomService);
  private readonly auth = inject(FirebaseAuthService);
  private readonly router = inject(Router);

  private readonly pageActive = signal(false);
  readonly busy = signal(false);
  readonly copied = signal(false);
  readonly localError = signal('');

  readonly letters = computed(() => normalizeCode(this.code()).split(''));
  readonly isHost = computed(() => {
    const room = this.rooms.room();
    return room !== null && room.hostId === this.auth.userId();
  });

  constructor() {
    effect(() => {
      if (!this.pageActive()) {
        return;
      }
      const room = this.rooms.room();
      if (!room || room.status === 'lobby') {
        return;
      }
      const path = room.status === 'finished' ? '/results' : '/play';
      void this.router.navigate([path, room.code], { replaceUrl: true });
    });
  }

  ionViewDidEnter(): void {
    this.pageActive.set(true);
  }

  ionViewWillLeave(): void {
    this.pageActive.set(false);
  }

  async ionViewWillEnter(): Promise<void> {
    this.localError.set('');
    const code = normalizeCode(this.code());
    if (code.length !== 4) {
      this.localError.set('The room code has 4 characters.');
      return;
    }

    try {
      await this.rooms.connect(code);
    } catch (error) {
      console.error(error);
      this.localError.set(errorText(error, 'The room could not be opened.'));
    }
  }

  readonly describeSource = sourceNote;

  async copyCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch (error) {
      console.error(error);
      this.localError.set('The code could not be copied. Say it out loud.');
    }
  }

  async startGame(): Promise<void> {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);
    this.localError.set('');
    try {
      await this.rooms.start();
    } catch (error) {
      console.error(error);
      this.localError.set(errorText(error, 'The game could not be started.'));
    } finally {
      this.busy.set(false);
    }
  }
}
