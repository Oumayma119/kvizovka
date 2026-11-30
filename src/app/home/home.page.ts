import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Camera, EncodingType } from '@capacitor/camera';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline } from 'ionicons/icons';

import { AvatarComponent } from '../components/avatar/avatar.component';
import { BottomNavComponent } from '../components/bottom-nav/bottom-nav.component';
import { isFirebaseConfigured } from '../firebase.client';
import { dataUrlFromPath, shrinkToSquare } from '../game/avatar';
import { errorText } from '../game/error-text';
import { offlineQuestions } from '../game/offline-questions';
import { DIFFICULTIES, TRIVIA_CATEGORIES } from '../game/questions';
import { normalizeCode } from '../game/room-code';
import type { QuestionSource, StoredQuestion } from '../models/question';
import { ProfileService } from '../services/profile.service';
import { RoomService } from '../services/room.service';
import { TriviaApiService } from '../services/trivia-api.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  imports: [
    AvatarComponent,
    BottomNavComponent,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
  ],
})
export class HomePage {
  private readonly router = inject(Router);
  private readonly rooms = inject(RoomService);
  private readonly trivia = inject(TriviaApiService);
  private readonly profile = inject(ProfileService);

  readonly configured = isFirebaseConfigured();
  readonly categories = TRIVIA_CATEGORIES;
  readonly difficulties = DIFFICULTIES;
  readonly name = signal('');
  readonly avatar = signal('');
  readonly code = signal('');
  readonly categoryId = signal(0);
  readonly difficulty = signal('easy');
  readonly amount = signal(5);
  readonly busy = signal(false);
  readonly errorMessage = signal('');

  constructor() {
    addIcons({ cameraOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    const saved = await this.profile.load();
    if (!this.name()) {
      this.name.set(saved.name);
    }
    if (!this.avatar()) {
      this.avatar.set(saved.avatar);
    }
  }

  onNameInput(event: Event): void {
    this.name.set(this.readValue(event));
  }

  onCodeInput(event: Event): void {
    this.code.set(normalizeCode(this.readValue(event)));
  }

  onCategory(event: Event): void {
    const value = Number(this.readValue(event));
    this.categoryId.set(Number.isNaN(value) ? 0 : value);
  }

  onDifficulty(event: Event): void {
    const value = this.readValue(event);
    this.difficulty.set(value === 'medium' ? 'medium' : 'easy');
  }

  onAmount(event: Event): void {
    this.amount.set(this.readValue(event) === '10' ? 10 : 5);
  }

  async takePhoto(): Promise<void> {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);
    this.errorMessage.set('');

    try {
      const photo = await Camera.takePhoto({
        quality: 70,
        targetWidth: 480,
        targetHeight: 480,
        correctOrientation: true,
        encodingType: EncodingType.JPEG,
      });
      if (!photo.webPath) {
        throw new Error('The camera did not return a picture.');
      }

      const source = await dataUrlFromPath(photo.webPath);
      const small = await shrinkToSquare(source, 160);
      this.avatar.set(small);
      await this.profile.save({ name: this.name().trim(), avatar: small });
    } catch (error) {
      console.error(error);
      this.errorMessage.set('You cancelled the photo, or it could not be saved.');
    } finally {
      this.busy.set(false);
    }
  }

  async clearAvatar(): Promise<void> {
    this.avatar.set('');
    await this.profile.save({ name: this.name().trim(), avatar: '' });
  }

  async createRoom(): Promise<void> {
    await this.run(async () => {
      const profile = await this.checkedProfile();
      let questions: StoredQuestion[];
      let source: QuestionSource = 'opentdb';

      try {
        questions = await this.trivia.loadQuestions(this.amount(), this.categoryId(), this.difficulty());
      } catch (error) {
        console.error(error);
        questions = offlineQuestions(this.amount());
        source = 'offline';
      }

      const code = await this.rooms.create(profile, questions, source);
      await this.router.navigate(['/lobby', code]);
    });
  }

  async joinRoom(): Promise<void> {
    await this.run(async () => {
      const profile = await this.checkedProfile();
      const code = normalizeCode(this.code());
      if (code.length !== 4) {
        throw new Error('The room code has 4 characters.');
      }

      const status = await this.rooms.join(code, profile);
      const path = status === 'finished' ? '/results' : status === 'lobby' ? '/lobby' : '/play';
      await this.router.navigate([path, code]);
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) {
      return;
    }
    if (!this.configured) {
      this.errorMessage.set('Fill in Firebase in environment.ts first. The steps are in the README.');
      return;
    }

    this.busy.set(true);
    this.errorMessage.set('');

    try {
      await action();
    } catch (error) {
      console.error(error);
      this.errorMessage.set(errorText(error, 'That did not work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  private async checkedProfile(): Promise<{ name: string; avatar: string }> {
    const name = this.name().trim();
    if (name.length < 2 || name.length > 16) {
      throw new Error('The name must be 2 to 16 characters.');
    }

    const profile = { name, avatar: this.avatar() };
    await this.profile.save(profile);
    return profile;
  }

  private readValue(event: Event): string {
    const detail = (event as CustomEvent<{ value?: string | number | null }>).detail;
    const value = detail?.value;
    return value === undefined || value === null ? '' : String(value);
  }
}
