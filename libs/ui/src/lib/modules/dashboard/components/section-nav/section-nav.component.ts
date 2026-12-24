import { Component, Input } from '@angular/core';

export interface SectionNavItem {
  label: string;
  icon: string;
  routerLink: string | string[];
}

export interface SectionNavSection {
  heading: string;
  items: SectionNavItem[];
}

@Component({
    selector: 'supremegaming-section-nav',
    templateUrl: './section-nav.component.html',
    styleUrls: ['./section-nav.component.scss'],
    standalone: false
})
export class SectionNavComponent {
  @Input()
  public sections: SectionNavSection[] = [];
}
