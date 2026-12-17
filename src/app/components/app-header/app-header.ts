import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

/**
 * The navigation at the top of every page.
 * Left: the page links. Right: "Log in", or "Log out" when logged in.
 *
 * Use it like this:  <app-header />
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, MatButtonModule, MatToolbarModule],
  templateUrl: './app-header.html',
  styleUrl: './app-header.css',
})
export class AppHeader {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** The template uses this to choose which buttons to show. */
  protected readonly isLoggedIn = this.auth.isLoggedIn;

  /** "Log out": wait until Firebase has logged out, then go to the login page. */
  protected async logOut(): Promise<void> {
    await this.auth.logOut();
    this.router.navigate(['/login']);
  }
}
