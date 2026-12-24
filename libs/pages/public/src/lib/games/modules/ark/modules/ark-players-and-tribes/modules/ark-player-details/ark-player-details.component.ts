import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { pluck } from 'rxjs/operators';

import { explorerGame } from '../../explorer-game';
import { PlayerDetailsComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-player-details',
    templateUrl: './ark-player-details.component.html',
    styleUrls: ['./ark-player-details.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PlayerDetailsComponent]
})
export class ArkPlayerDetailsComponent implements OnInit {
  public game: string;
  public playerId: Observable<string>;

  constructor(private readonly route: ActivatedRoute) {
    this.game = explorerGame(route);
  }

  public ngOnInit() {
    this.playerId = this.route.params.pipe(pluck('id'));
  }
}
