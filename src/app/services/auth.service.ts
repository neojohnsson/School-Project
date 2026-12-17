import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Auth,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from '@angular/fire/auth';

/**
 * Creating accounts, logging in and logging out with Firebase Authentication.
 * Firebase checks the password on its server and remembers the session in the browser,
 * so a reload does not log you out.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(Auth);

  /** authState = an Observable that sends the logged-in user (or null) every time it changes. */
  readonly user$ = authState(this.auth);

  /** The same as a signal, so templates can use it. */
  readonly user = toSignal(this.user$, { initialValue: null });

  /** true = logged in. Same name as before, so the header keeps working. */
  readonly isLoggedIn = computed(() => this.user() !== null);

  /** Throws an error if Firebase says the email or password is wrong. */
  async logIn(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email, password);
  }

  /**
   * Creates a new user in Firebase and logs in as that user right away.
   * Throws an error if the email already has an account.
   */
  async register(email: string, password: string): Promise<void> {
    await createUserWithEmailAndPassword(this.auth, email, password);
  }

  async logOut(): Promise<void> {
    await signOut(this.auth);
  }
}
