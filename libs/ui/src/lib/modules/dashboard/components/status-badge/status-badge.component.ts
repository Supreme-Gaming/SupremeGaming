import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-status-badge',
    templateUrl: './status-badge.component.html',
    styleUrls: ['./status-badge.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class StatusBadgeComponent {
  @Input()
  public status = 'register';
}
