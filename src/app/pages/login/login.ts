import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AppHeader } from '../../components/app-header/app-header';
import { AuthService } from '../../services/auth.service';
import { passwordProblem } from '../../utils/password-check';

/**
 * Login page (page 1 in Figma). The same form is used for two things:
 *  - "Log in": Firebase checks the email and password
 *  - "Create account": makes a new user in Firebase. Only here must the password follow our
 *    rule (8 characters, 2 capital letters, 1 number, 1 special character), because users
 *    added in the Firebase console can have any password.
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, AppHeader, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  /** The Router lets us change page from code (instead of a link). */
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  /** false = "Log in", true = "Create account" */
  protected readonly registering = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly waiting = signal(false); // true while we wait for Firebase
  /** The small text under the fields, for example "Wrong email or password." */
  protected readonly message = signal('');

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, (control) => this.checkPasswordRule(control)],
    }),
  });

  protected togglePassword(): void {
    this.showPassword.update((shown) => !shown);
  }

  /** Changes between "Log in" and "Create account". What you typed stays, old errors go away. */
  protected switchMode(formDirective: FormGroupDirective): void {
    this.registering.update((registering) => !registering);
    this.message.set('');
    formDirective.resetForm(this.form.getRawValue());
  }

  /** The black button (also runs when you press Enter in a field). */
  protected async submit(): Promise<void> {
    if (this.form.invalid || this.waiting()) return; // the fields show what is wrong
    const { email, password } = this.form.getRawValue();

    this.waiting.set(true);
    this.message.set('');
    try {
      if (this.registering()) {
        await this.auth.register(email, password);
      } else {
        await this.auth.logIn(email, password);
      }
      this.router.navigate(['/home']);
    } catch (error) {
      this.message.set(errorText(error));
    } finally {
      this.waiting.set(false);
    }
  }

  /** Validator: new passwords must follow our rule. The error holds the text to show. */
  private checkPasswordRule(control: AbstractControl<string>): ValidationErrors | null {
    if (!this.registering() || !control.value) return null;
    const problem = passwordProblem(control.value);
    return problem ? { rule: problem } : null;
  }
}

/** Turns Firebase's error codes into a text for the user. */
function errorText(error: unknown): string {
  switch ((error as { code?: string }).code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Wrong email or password.';
    case 'auth/email-already-in-use':
      return 'That email already has an account. Log in instead.';
    case 'auth/invalid-email':
      return 'Write a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a moment and try again.';
    default:
      return 'Something went wrong. Check your internet and try again.';
  }
}
