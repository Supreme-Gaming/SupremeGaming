import { Component, ChangeDetectionStrategy } from '@angular/core';
import { PlayerSearchListComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-player-list',
    templateUrl: './atlas-player-list.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PlayerSearchListComponent]
})
export class AtlasPlayerListComponent {}
