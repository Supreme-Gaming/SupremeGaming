import { Component, Input } from '@angular/core';

@Component({
  selector: 'supremegaming-status-dot',
  templateUrl: './status-dot.component.html',
  styleUrls: ['./status-dot.component.scss'],
})
export class StatusDotComponent {
  @Input()
  public status: 'online' | 'offline' | 'busy' = 'busy';

  @Input()
  public label = '';
}
