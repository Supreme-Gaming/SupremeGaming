import { Component, Input } from '@angular/core';

import { PlayerLookup } from '@supremegaming/common/interfaces';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-player-table',
    templateUrl: './player-table.component.html',
    styleUrls: ['./player-table.component.scss'],
    standalone: false
})
export class PlayerTableComponent extends AbstractResourceTableComponent<PlayerLookup> {
  @Input()
  public columnsVisible: Array<string>;
}
