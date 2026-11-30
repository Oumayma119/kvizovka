import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, setDoc, updateDoc } from 'firebase/firestore';

import { firestore } from '../firebase.client';
import { QUESTION_MS, REVEAL_MS, nextHostAction } from '../game/game-rules';
import { toPublicQuestion } from '../game/questions';
import { makeRoomCode } from '../game/room-code';
import type { Answer } from '../models/answer';
import type { Player } from '../models/player';
import type { Profile } from '../models/profile';
import type { QuestionSource, StoredQuestion } from '../models/question';
import { readRoom, type Room } from '../models/room';

import { FirebaseAuthService } from './firebase-auth.service';

const BANK_KEY = 'kvizovka-bank';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private readonly auth = inject(FirebaseAuthService);

  private readonly roomState = signal<Room | null>(null);
  private readonly playersState = signal<Player[]>([]);
  private readonly answersState = signal<Answer[]>([]);
  private readonly readyState = signal(false);
  private readonly errorState = signal('');

  readonly room = this.roomState.asReadonly();
  readonly players = this.playersState.asReadonly();
  readonly answers = this.answersState.asReadonly();
  readonly ready = this.readyState.asReadonly();
  readonly errorMessage = this.errorState.asReadonly();

  private uid = '';
  private activeCode: string | null = null;
  private connectPromise: Promise<void> | null = null;
  private stops: (() => void)[] = [];
  private bank: StoredQuestion[] = [];
  private bankCode: string | null = null;
  private lastActionKey = '';
  private advancing = false;

  async create(profile: Profile, questions: StoredQuestion[], source: QuestionSource): Promise<string> {
    const uid = await this.auth.initialize();
    const database = this.database();
    const code = await this.freeCode(database);
    const createdAt = new Date().toISOString();
    const room: Room = {
      code,
      hostId: uid,
      status: 'lobby',
      questionIndex: 0,
      questionStartedAt: 0,
      revealStartedAt: 0,
      durationMs: QUESTION_MS,
      revealMs: REVEAL_MS,
      questions: questions.map(toPublicQuestion),
      correctIndex: null,
      revealedCorrect: [],
      questionSource: source,
      createdAt,
    };
    const player = this.playerFrom(uid, profile);

    const roomRef = doc(database, 'rooms', code);
    try {
      await setDoc(roomRef, room);
      await setDoc(doc(database, 'rooms', code, 'players', uid), player);
    } catch (error) {
      await deleteDoc(roomRef).catch(() => undefined);
      throw error;
    }

    // The room code exists once the room document is saved. The answer key stays
    // on this device when the private bank write is rejected.
    await this.rememberBank(code, questions);
    await setDoc(doc(database, 'rooms', code, 'private', 'bank'), { questions }).catch((error: unknown) => {
      console.error(error);
    });

    await this.connect(code);
    return code;
  }

  async join(code: string, profile: Profile): Promise<Room['status']> {
    const uid = await this.auth.initialize();
    const database = this.database();
    const roomRef = doc(database, 'rooms', code);
    const snapshot = await getDoc(roomRef);
    if (!snapshot.exists()) {
      throw new Error('No room exists with this code.');
    }

    const room = readRoom(snapshot.data());
    if (!room) {
      throw new Error('The room data has an unexpected shape.');
    }

    const playerRef = doc(database, 'rooms', code, 'players', uid);
    if (room.status === 'lobby') {
      await setDoc(playerRef, this.playerFrom(uid, profile));
    } else {
      const playerSnapshot = await getDoc(playerRef);
      if (!playerSnapshot.exists()) {
        throw new Error('The game already started. A new player can join only in the lobby.');
      }
    }

    await this.connect(code);
    return this.roomState()?.status ?? room.status;
  }

  connect(code: string): Promise<void> {
    if (this.activeCode === code && this.connectPromise) {
      return this.connectPromise;
    }

    this.disconnect();
    this.activeCode = code;
    this.readyState.set(false);
    this.errorState.set('');
    this.connectPromise = this.listen(code).catch((error: unknown) => {
      this.connectPromise = null;
      throw error;
    });
    return this.connectPromise;
  }

  disconnect(): void {
    for (const stop of this.stops) {
      stop();
    }
    this.stops = [];
    this.connectPromise = null;
    this.activeCode = null;
    this.bank = [];
    this.bankCode = null;
    this.lastActionKey = '';
    this.roomState.set(null);
    this.playersState.set([]);
    this.answersState.set([]);
    this.readyState.set(false);
    this.errorState.set('');
  }

  async start(): Promise<void> {
    const room = this.roomState();
    if (!room) {
      throw new Error('The room is not loaded.');
    }
    if (room.hostId !== this.uid) {
      throw new Error('Only the host can start the game.');
    }
    if (room.status !== 'lobby') {
      return;
    }
    if (this.bank.length === 0) {
      await this.readBank(room.code);
    }
    if (this.bank.length === 0) {
      throw new Error('Questions could not be loaded. Create the room again.');
    }

    await updateDoc(doc(this.database(), 'rooms', room.code), {
      status: 'question',
      questionIndex: 0,
      questionStartedAt: Date.now(),
      revealStartedAt: 0,
      correctIndex: null,
      revealedCorrect: [],
    });
  }

  async submitAnswer(choiceIndex: number, now: number): Promise<void> {
    const room = this.roomState();
    if (!room || room.status !== 'question') {
      throw new Error('This question is no longer open.');
    }

    const already = this.answersState().some(
      (answer) => answer.playerId === this.uid && answer.questionIndex === room.questionIndex,
    );
    if (already) {
      return;
    }

    const elapsedMs = Math.round(Math.min(Math.max(now - room.questionStartedAt, 0), room.durationMs));
    const answer: Answer = {
      playerId: this.uid,
      questionIndex: room.questionIndex,
      choiceIndex,
      elapsedMs,
    };

    await setDoc(doc(this.database(), 'rooms', room.code, 'answers', `${room.questionIndex}_${this.uid}`), answer);
  }

  async advance(now: number): Promise<void> {
    const room = this.roomState();
    if (!room || room.hostId !== this.uid || this.advancing) {
      return;
    }
    if (room.hostId === this.uid && this.bankCode !== room.code) {
      return;
    }

    const action = nextHostAction({
      status: room.status,
      questionIndex: room.questionIndex,
      questionCount: room.questions.length,
      questionStartedAt: room.questionStartedAt,
      revealStartedAt: room.revealStartedAt,
      now,
      durationMs: room.durationMs,
      revealMs: room.revealMs,
      answerCount: this.answersState().filter((answer) => answer.questionIndex === room.questionIndex).length,
      playerCount: this.playersState().length,
    });
    if (action === 'wait') {
      return;
    }

    const actionKey = `${room.status}:${room.questionIndex}:${action}`;
    if (this.lastActionKey === actionKey) {
      return;
    }

    this.advancing = true;
    this.lastActionKey = actionKey;

    try {
      const roomRef = doc(this.database(), 'rooms', room.code);
      if (action === 'reveal') {
        const correctIndex = this.bank[room.questionIndex]?.correctIndex;
        if (correctIndex === undefined) {
          throw new Error('The host is missing the correct answer. Create the room again.');
        }
        await updateDoc(roomRef, {
          status: 'reveal',
          revealStartedAt: now,
          correctIndex,
          revealedCorrect: [...room.revealedCorrect, correctIndex],
        });
      } else if (action === 'next') {
        await updateDoc(roomRef, {
          status: 'question',
          questionIndex: room.questionIndex + 1,
          questionStartedAt: now,
          revealStartedAt: 0,
          correctIndex: null,
        });
      } else {
        await updateDoc(roomRef, { status: 'finished' });
      }
    } catch (error) {
      this.lastActionKey = '';
      console.error(error);
      this.errorState.set(error instanceof Error ? error.message : 'The round could not move forward.');
    } finally {
      this.advancing = false;
    }
  }

  private async listen(code: string): Promise<void> {
    this.uid = await this.auth.initialize();
    const database = this.database();
    const roomRef = doc(database, 'rooms', code);

    await new Promise<void>((resolve) => {
      const stopRoom = onSnapshot(
        roomRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            this.roomState.set(null);
            this.errorState.set('The room does not exist.');
          } else {
            const room = readRoom(snapshot.data());
            this.roomState.set(room);
            if (!room) {
              this.errorState.set('The room data has an unexpected shape.');
            } else if (room.hostId === this.uid) {
              void this.readBank(code).catch((bankError: unknown) => {
                console.error(bankError);
                this.errorState.set('Correct answers could not be loaded.');
              });
            }
          }
          this.readyState.set(true);
          resolve();
        },
        (error) => {
          console.error(error);
          this.errorState.set('The connection to the room dropped.');
          this.readyState.set(true);
          resolve();
        },
      );
      this.stops.push(stopRoom);
    });

    const stopPlayers = onSnapshot(
      query(collection(database, 'rooms', code, 'players'), orderBy('joinedAt', 'asc')),
      (snapshot) => {
        this.playersState.set(snapshot.docs.map((item) => item.data() as Player));
      },
      (error) => {
        console.error(error);
        this.errorState.set('Players could not be loaded.');
      },
    );

    const stopAnswers = onSnapshot(
      collection(database, 'rooms', code, 'answers'),
      (snapshot) => {
        this.answersState.set(snapshot.docs.map((item) => item.data() as Answer));
      },
      (error) => {
        console.error(error);
        this.errorState.set('Answers could not be loaded.');
      },
    );

    this.stops.push(stopPlayers, stopAnswers);
  }

  private async readBank(code: string): Promise<void> {
    if (this.bankCode === code && this.bank.length > 0) {
      return;
    }

    try {
      const snapshot = await getDoc(doc(this.database(), 'rooms', code, 'private', 'bank'));
      const questions = snapshot.data()?.['questions'];
      if (Array.isArray(questions) && questions.length > 0) {
        this.bank = questions as StoredQuestion[];
        this.bankCode = code;
        return;
      }
    } catch (error) {
      console.error(error);
    }

    try {
      const { value } = await Preferences.get({ key: BANK_KEY });
      if (value === null) {
        return;
      }

      const parsed: unknown = JSON.parse(value);
      if (typeof parsed !== 'object' || parsed === null) {
        return;
      }

      const saved = parsed as { code?: unknown; questions?: unknown };
      if (saved.code !== code || !Array.isArray(saved.questions)) {
        return;
      }

      this.bank = saved.questions as StoredQuestion[];
      this.bankCode = code;
    } catch (error) {
      console.error(error);
    }
  }

  private async rememberBank(code: string, questions: StoredQuestion[]): Promise<void> {
    this.bank = questions;
    this.bankCode = code;

    try {
      await Preferences.set({
        key: BANK_KEY,
        value: JSON.stringify({ code, questions }),
      });
    } catch (error) {
      console.error(error);
    }
  }

  private async freeCode(database: NonNullable<typeof firestore>): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = makeRoomCode();
      const snapshot = await getDoc(doc(database, 'rooms', code));
      if (!snapshot.exists()) {
        return code;
      }
    }

    throw new Error('A room code could not be created. Try again.');
  }

  private playerFrom(uid: string, profile: Profile): Player {
    return {
      id: uid,
      name: profile.name.trim(),
      avatar: profile.avatar,
      joinedAt: new Date().toISOString(),
    };
  }

  private database(): NonNullable<typeof firestore> {
    if (!firestore) {
      throw new Error('Firebase is not filled in. Add it to environment.ts. The steps are in the README.');
    }
    return firestore;
  }
}
