import { Component, HostBinding, Input, ChangeDetectionStrategy } from '@angular/core';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServerOverviewComponent } from '../server-overview/server-overview.component';

@Component({
    selector: 'supremegaming-server-list',
    templateUrl: './server-list.component.html',
    styleUrls: ['./server-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ServerOverviewComponent]
})
export class ServerListComponent {
  @Input()
  public servers: Array<GameServer>;

  @Input()
  public columnWidth: number;

  @Input()
  public queryStatus = true;

  @HostBinding('style.gridTemplateColumns')
  public get gridColumns() {
    return `repeat(${this.columnWidth || 3}, 1fr)`;
  }
}
