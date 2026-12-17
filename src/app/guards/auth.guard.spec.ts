import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';

import { FakeAuthService, provideFakeAuth } from '../../testing/fake-auth';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideFakeAuth()] });
  });

  /** Runs the guard like Angular does when you try to open a page, and waits for its answer. */
  const runGuard = () =>
    firstValueFrom(
      TestBed.runInInjectionContext(
        () => authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as Observable<boolean | UrlTree>,
      ),
    );

  it('sends you to the login page when you are logged out', async () => {
    const result = await runGuard();
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('lets you in when you are logged in', async () => {
    (TestBed.inject(AuthService) as unknown as FakeAuthService).setLoggedIn(true);
    expect(await runGuard()).toBe(true);
  });
});
