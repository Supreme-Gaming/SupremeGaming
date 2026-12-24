import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { explorerGame } from '../../explorer-game';

@Component({
    selector: 'supremegaming-ark-players-list',
    templateUrl: './ark-players-list.component.html',
    styleUrls: ['./ark-players-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ArkPlayersListComponent {
  public game: string;

  constructor(private readonly route: ActivatedRoute) {
    this.game = explorerGame(route);
  }
}
