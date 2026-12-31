import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { pluck } from 'rxjs/operators';
import { PlayerDetailsComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-player-details',
    templateUrl: './atlas-player-details.component.html',
    styleUrls: ['./atlas-player-details.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PlayerDetailsComponent]
})
export class AtlasPlayerDetailsComponent implements OnInit {
  public playerId: Observable<string>;

  constructor(private readonly route: ActivatedRoute) {}

  public ngOnInit() {
    this.playerId = this.route.params.pipe(pluck('id'));
  }
}
