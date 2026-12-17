import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { FAKE_PASSWORD, TAKEN_EMAIL, provideFakeAuth } from '../../../testing/fake-auth';
import { AuthService } from '../../services/auth.service';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let page: HTMLElement;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideFakeAuth()], // a fake Firebase login
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    page = fixture.nativeElement;
    router = TestBed.inject(Router);
    // Pretend to change page, so we can check WHERE the login wants to go.
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
  });

  const type = (id: string, value: string) => {
    const input = page.querySelector<HTMLInputElement>('#' + id)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const click = async (text: string) => {
    const buttons = Array.from(page.querySelectorAll('button'));
    buttons.find((button) => button.textContent?.trim() === text)!.click();
    // Logging in waits for (fake) Firebase, so the test waits a moment too
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const message = () => page.querySelector('.message')?.textContent?.trim();
  const fieldErrors = () =>
    Array.from(page.querySelectorAll('mat-error')).map((el) => el.textContent?.trim());
  const isLoggedIn = () => TestBed.inject(AuthService).isLoggedIn();

  it('shows errors when the fields are empty', async () => {
    await click('Log in');

    expect(fieldErrors()).toEqual(['Write a valid email address.', 'Write your password.']);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('logs in with the right password', async () => {
    type('email', 'ash@test.se');
    type('password', FAKE_PASSWORD);
    await click('Log in');

    expect(isLoggedIn()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('lets Firebase decide about simple passwords (users added in the console)', async () => {
    const logIn = vi.spyOn(TestBed.inject(AuthService), 'logIn');
    type('email', 'ash@test.se');
    type('password', 'simple'); // breaks our rule, but the rule is only for new accounts
    await click('Log in');

    expect(logIn).toHaveBeenCalledWith('ash@test.se', 'simple');
    expect(message()).toBe('Wrong email or password.'); // the fake only knows FAKE_PASSWORD
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('creates an account and logs in', async () => {
    await click('Create account'); // changes the form to "Create account"
    expect(page.querySelector('h1')?.textContent).toContain('Create account');

    const register = vi.spyOn(TestBed.inject(AuthService), 'register');
    type('email', 'misty@test.se');
    type('password', 'PasSword123!');
    await click('Create account');

    expect(register).toHaveBeenCalledWith('misty@test.se', 'PasSword123!');
    expect(isLoggedIn()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('does not create an account with a weak password', async () => {
    await click('Create account');
    const register = vi.spyOn(TestBed.inject(AuthService), 'register');
    type('email', 'misty@test.se');
    type('password', 'password');
    await click('Create account');

    expect(fieldErrors()).toEqual(['The password needs at least 2 capital letters.']);
    expect(register).not.toHaveBeenCalled();
  });

  it('says so when the email already has an account', async () => {
    await click('Create account');
    type('email', TAKEN_EMAIL);
    type('password', 'PasSword123!');
    await click('Create account');

    expect(message()).toBe('That email already has an account. Log in instead.');
    expect(isLoggedIn()).toBe(false);
  });

  it('cannot change to "Create account" while it waits for Firebase', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'logIn').mockReturnValue(new Promise(() => {}));
    type('email', 'ash@test.se');
    type('password', FAKE_PASSWORD);
    await click('Log in');

    const buttons = Array.from(page.querySelectorAll('button'));
    const create = buttons.find((button) => button.textContent?.trim() === 'Create account')!;
    expect(create.disabled).toBe(true);
  });

  it('shows the password after clicking Show', async () => {
    const password = page.querySelector<HTMLInputElement>('#password')!;
    expect(password.type).toBe('password');

    await click('Show');

    expect(password.type).toBe('text');
  });
});
