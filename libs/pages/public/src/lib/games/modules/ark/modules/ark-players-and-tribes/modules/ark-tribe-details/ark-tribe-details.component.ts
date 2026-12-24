import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { pluck } from 'rxjs/operators';

import { explorerGame } from '../../explorer-game';
import { TribeDetailsComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-tribe-details',
    templateUrl: './ark-tribe-details.component.html',
    styleUrls: ['./ark-tribe-details.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TribeDetailsComponent]
})
export class ArkTribeDetailsComponent implements OnInit {
  public game: string;
  public tribeId: Observable<string>;

  constructor(private readonly route: ActivatedRoute) {
    this.game = explorerGame(route);
  }

  public ngOnInit(): void {
    this.tribeId = this.route.params.pipe(pluck('id'));
  }
}
