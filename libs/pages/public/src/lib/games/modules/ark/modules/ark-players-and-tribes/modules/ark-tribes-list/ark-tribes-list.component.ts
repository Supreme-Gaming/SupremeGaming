import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { explorerGame } from '../../explorer-game';

@Component({
    selector: 'supremegaming-ark-tribes-list',
    templateUrl: './ark-tribes-list.component.html',
    styleUrls: ['./ark-tribes-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ArkTribesListComponent {
  public game: string;

  constructor(private readonly route: ActivatedRoute) {
    this.game = explorerGame(route);
  }
}
