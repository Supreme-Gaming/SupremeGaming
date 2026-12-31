import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-ark-players-and-tribes',
    templateUrl: './ark-players-and-tribes.component.html',
    styleUrls: ['./ark-players-and-tribes.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, RouterLinkActive, RouterOutlet]
})
export class ArkPlayersAndTribesComponent {}
