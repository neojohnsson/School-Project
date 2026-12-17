import { signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../app/services/auth.service';

/** In the fake, this is the only password that works (like a user added in Firebase). */
export const FAKE_PASSWORD = 'PasSword123!';

/** In the fake, this email already has an account. */
export const TAKEN_EMAIL = 'taken@test.se';

/** Makes an error like Firebase's, with a `code`. */
const firebaseError = (code: string) => Object.assign(new Error(code), { code });

/**
 * A fake AuthService for the tests, so they do not need a real Firebase project.
 * It has the same parts the app uses: isLoggedIn, user$, logIn, register and logOut.
 */
export class FakeAuthService {
  private readonly loggedIn = signal(false);
  private readonly users = new BehaviorSubject<{ uid: string } | null>(null);

  readonly isLoggedIn = this.loggedIn.asReadonly();
  readonly user$ = this.users.asObservable();

  /** Like Firebase: throws an error if the password is wrong. */
  async logIn(email: string, password: string): Promise<void> {
    if (!email || password !== FAKE_PASSWORD) throw firebaseError('auth/invalid-credential');
    this.setLoggedIn(true);
  }

  /** Like Firebase: throws an error if the email is taken, otherwise you are logged in. */
  async register(email: string, _password: string): Promise<void> {
    if (email === TAKEN_EMAIL) throw firebaseError('auth/email-already-in-use');
    this.setLoggedIn(true);
  }

  async logOut(): Promise<void> {
    this.setLoggedIn(false);
  }

  /** Lets a test start logged in. */
  setLoggedIn(value: boolean): void {
    this.loggedIn.set(value);
    this.users.next(value ? { uid: 'test-user' } : null);
  }
}

/** Use it in a test like this:  providers: [provideFakeAuth()] */
export function provideFakeAuth() {
  return { provide: AuthService, useClass: FakeAuthService };
}
