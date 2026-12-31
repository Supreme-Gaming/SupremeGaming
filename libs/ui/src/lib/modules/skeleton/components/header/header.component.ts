import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { SessionService, UserSession } from '@supremegaming/common/ngx/auth';
import { RouterLinkActive, RouterLink } from '@angular/router';

import { ButtonComponent } from '../../../forms/components/button/button.component';

@Component({
    selector: 'supremegaming-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLinkActive, RouterLink, ButtonComponent]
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
