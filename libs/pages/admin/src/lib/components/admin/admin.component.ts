import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { HlmSidebarImports } from '@supremegaming/ui/helm/sidebar';

@Component({
  selector: 'supremegaming-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HlmSidebarImports, RouterLink, RouterLinkActive, RouterOutlet],
})
export class AdminComponent implements OnInit {
  public canManageConnectors = false;

  constructor(private readonly sessions: SessionService) {}

  public ngOnInit(): void {
    this.sessions.hasPermission('connectors.manage').subscribe((allowed) => {
      this.canManageConnectors = allowed;
    });
  }
}
