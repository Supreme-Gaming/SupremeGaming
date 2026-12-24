import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-status-dot',
    templateUrl: './status-dot.component.html',
    styleUrls: ['./status-dot.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class StatusDotComponent {
  @Input()
  public status: 'online' | 'offline' | 'busy' = 'busy';

  @Input()
  public label = '';
}
