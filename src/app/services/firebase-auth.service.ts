import { Injectable, signal } from '@angular/core';
import { signInAnonymously } from 'firebase/auth';

import { firebaseAuth } from '../firebase.client';

const MISSING_FIREBASE = 'Firebase is not filled in. Add it to environment.ts. The steps are in the README.';

@Injectable({ providedIn: 'root' })
export class FirebaseAuthService {
  private readonly userIdState = signal<string | null>(null);
  readonly userId = this.userIdState.asReadonly();
  private signInPromise: Promise<string> | null = null;

  initialize(): Promise<string> {
    this.signInPromise ??= this.signIn().catch((error: unknown) => {
      this.signInPromise = null;
      throw error;
    });
    return this.signInPromise;
  }

  private async signIn(): Promise<string> {
    if (!firebaseAuth) {
      throw new Error(MISSING_FIREBASE);
    }

    await firebaseAuth.authStateReady();

    let user = firebaseAuth.currentUser;
    if (user === null) {
      const result = await signInAnonymously(firebaseAuth);
      user = result.user;
    }

    this.userIdState.set(user.uid);
    return user.uid;
  }
}
