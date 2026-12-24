import { Component, Input } from '@angular/core';

@Component({
    selector: 'supremegaming-status-badge',
    templateUrl: './status-badge.component.html',
    styleUrls: ['./status-badge.component.scss'],
    standalone: false
})
export class StatusBadgeComponent {
  @Input()
  public status = 'register';
}
