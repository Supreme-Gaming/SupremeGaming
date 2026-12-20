import { Component } from '@angular/core';

import { SectionNavSection } from '@supremegaming/ui';

@Component({
  selector: 'supremegaming-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
})
export class AdminComponent {
  public readonly tocSections: SectionNavSection[] = [
    {
      heading: 'Infrastructure',
      items: [
        { label: 'Hosts', icon: 'dns', routerLink: ['hosts'] },
        { label: 'Servers', icon: 'sports_esports', routerLink: ['servers'] },
      ],
    },
  ];
}
