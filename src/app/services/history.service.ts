import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import type { GameRecord } from '../models/game-record';
import { isGameRecord } from '../models/game-record';

const HISTORY_KEY = 'kvizovka-history';

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly recordsState = signal<GameRecord[]>([]);
  private readonly initializedState = signal(false);
  private initializationPromise: Promise<void> | null = null;

  readonly records = this.recordsState.asReadonly();
  readonly initialized = this.initializedState.asReadonly();

  initialize(): Promise<void> {
    this.initializationPromise ??= this.load();
    return this.initializationPromise;
  }

  async add(record: GameRecord): Promise<void> {
    await this.initialize();
    if (this.recordsState().some((item) => item.id === record.id)) {
      return;
    }

    this.recordsState.update((records) => [record, ...records]);
    await this.persist();
  }

  async clear(): Promise<void> {
    await this.initialize();
    this.recordsState.set([]);
    await Preferences.remove({ key: HISTORY_KEY });
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: HISTORY_KEY });
      if (value === null) {
        this.recordsState.set([]);
        return;
      }

      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) {
        throw new Error('Stored history is not an array.');
      }

      this.recordsState.set(parsed.filter(isGameRecord));
    } catch (error) {
      console.error('Game history could not be loaded.', error);
      this.recordsState.set([]);
    } finally {
      this.initializedState.set(true);
    }
  }

  private async persist(): Promise<void> {
    await Preferences.set({
      key: HISTORY_KEY,
      value: JSON.stringify(this.recordsState()),
    });
  }
}
