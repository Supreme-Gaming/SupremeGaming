import { Component, OnInit } from '@angular/core';

import { SupremeGamingEnvironment } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { SessionService, UserSession } from '@supremegaming/data-access';

@Component({
  selector: 'supremegaming-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit {
  public session: UserSession | null = null;

  private readonly apiUrl: string;

  constructor(private readonly env: EnvironmentService, private readonly sessions: SessionService) {
    this.apiUrl = this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl');
  }

  public ngOnInit(): void {
    this.sessions.current().subscribe((session) => {
      this.session = session;
    });
  }

  public get steamLoginHref(): string {
    const page = `${window.location.origin}${window.location.pathname}${window.location.search}`;

    return `${this.apiUrl}/auth/steam?returnTo=${encodeURIComponent(page)}`;
  }

  public logout(event: Event): void {
    event.preventDefault();

    this.sessions.logout().subscribe(() => {
      this.session = null;
    });
  }
}
