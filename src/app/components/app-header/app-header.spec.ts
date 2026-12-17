import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { FakeAuthService, provideFakeAuth } from '../../../testing/fake-auth';
import { AuthService } from '../../services/auth.service';
import { AppHeader } from './app-header';

describe('AppHeader', () => {
  let fixture: ComponentFixture<AppHeader>;
  let header: HTMLElement;
  let auth: FakeAuthService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppHeader],
      providers: [provideRouter([]), provideFakeAuth()],
    }).compileComponents();

    auth = TestBed.inject(AuthService) as unknown as FakeAuthService;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(AppHeader);
    header = fixture.nativeElement;
    await fixture.whenStable();
  });

  /** The texts of the account buttons on the right. */
  const accountButtons = () =>
    Array.from(header.querySelectorAll('.account a, .account button')).map((el) =>
      el.textContent?.trim(),
    );
  const click = (text: string) => {
    const buttons = Array.from(header.querySelectorAll<HTMLElement>('.account button'));
    buttons.find((button) => button.textContent?.trim() === text)!.click();
  };

  it('shows "Log in" when you are logged out', () => {
    expect(accountButtons()).toEqual(['Log in']);
  });

  it('shows "Log out" when you are logged in', async () => {
    auth.setLoggedIn(true);
    await fixture.whenStable();

    expect(accountButtons()).toEqual(['Log out']);
  });

  it('logs out and goes to the login page', async () => {
    auth.setLoggedIn(true);
    await fixture.whenStable();

    click('Log out');
    await fixture.whenStable();

    expect(auth.isLoggedIn()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
