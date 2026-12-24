import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { SectionNavSection, StickySplitLayoutComponent, SectionNavComponent } from '@supremegaming/ui';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-admin',
    templateUrl: './admin.component.html',
    styleUrls: ['./admin.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [StickySplitLayoutComponent, SectionNavComponent, RouterOutlet]
})
export class AdminComponent implements OnInit {
  public tocSections: SectionNavSection[] = [
    {
      heading: 'Infrastructure',
      items: [
        { label: 'Hosts', icon: 'dns', routerLink: ['hosts'] },
        { label: 'Servers', icon: 'sports_esports', routerLink: ['servers'] },
      ],
    },
  ];

  constructor(private readonly sessions: SessionService) {}

  public ngOnInit(): void {
    this.sessions.hasPermission('connectors.manage').subscribe((allowed) => {
      if (!allowed) {
        return;
      }

      this.tocSections = [
        {
          heading: 'Infrastructure',
          items: [
            { label: 'Hosts', icon: 'dns', routerLink: ['hosts'] },
            { label: 'Servers', icon: 'sports_esports', routerLink: ['servers'] },
            { label: 'Connectors', icon: 'cable', routerLink: ['connectors'] },
          ],
        },
      ];
    });
  }
}
