import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLinkActive, RouterLink } from '@angular/router';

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
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLinkActive, RouterLink]
})
export class SectionNavComponent {
  @Input()
  public sections: SectionNavSection[] = [];
}
