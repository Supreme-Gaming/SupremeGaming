import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { explorerGame } from '../../explorer-game';
import { TribeSearchListComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-tribes-list',
    templateUrl: './ark-tribes-list.component.html',
    styleUrls: ['./ark-tribes-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TribeSearchListComponent]
})
export class ArkTribesListComponent {
  public game: string;

  constructor(private readonly route: ActivatedRoute) {
    this.game = explorerGame(route);
  }
}
