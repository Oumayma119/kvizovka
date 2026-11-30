import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import type { Profile } from '../models/profile';
import { isProfile } from '../models/profile';

const PROFILE_KEY = 'kvizovka-profile';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly profileState = signal<Profile>({ name: '', avatar: '' });
  readonly profile = this.profileState.asReadonly();
  private loadPromise: Promise<Profile> | null = null;

  load(): Promise<Profile> {
    this.loadPromise ??= this.read();
    return this.loadPromise;
  }

  async save(profile: Profile): Promise<void> {
    const next = { name: profile.name.trim(), avatar: profile.avatar };
    this.profileState.set(next);
    await Preferences.set({ key: PROFILE_KEY, value: JSON.stringify(next) });
  }

  private async read(): Promise<Profile> {
    const empty = { name: '', avatar: '' };

    try {
      const { value } = await Preferences.get({ key: PROFILE_KEY });
      if (value === null) {
        return empty;
      }

      const parsed: unknown = JSON.parse(value);
      if (!isProfile(parsed)) {
        return empty;
      }

      this.profileState.set(parsed);
      return parsed;
    } catch (error) {
      console.error('The profile could not be loaded.', error);
      return empty;
    }
  }
}
