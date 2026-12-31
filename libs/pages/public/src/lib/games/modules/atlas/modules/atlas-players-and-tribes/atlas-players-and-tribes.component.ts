import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-atlas-players-and-tribes',
    templateUrl: './atlas-players-and-tribes.component.html',
    styleUrls: ['./atlas-players-and-tribes.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, RouterLinkActive, RouterOutlet]
})
export class AtlasPlayersAndTribesComponent {}
