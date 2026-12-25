import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { SessionService, UserSession } from '@supremegaming/common/ngx/auth';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmDropdownMenuImports } from '@supremegaming/ui/helm/dropdown-menu';
import { HlmNavigationMenuImports } from '@supremegaming/ui/helm/navigation-menu';

@Component({
  selector: 'supremegaming-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLinkActive, RouterLink, HlmNavigationMenuImports, HlmDropdownMenuImports, HlmButtonImports],
})
export class HeaderComponent implements OnInit {
  public session: UserSession | null = null;

  constructor(private readonly sessions: SessionService) {}

  public ngOnInit(): void {
    this.sessions.current().subscribe((session) => {
      this.session = session;
    });
  }

  public get steamLoginHref(): string {
    const page = `${window.location.origin}${window.location.pathname}${window.location.search}`;

    return this.sessions.steamLoginHref(page);
  }

  public logout(event: Event): void {
    event.preventDefault();

    this.sessions.logout().subscribe(() => {
      this.session = null;
    });
  }

  public get canViewAdmin(): boolean {
    return this.session?.permissions.includes('admin.view') === true;
  }
}
