import { Component, ChangeDetectionStrategy } from '@angular/core';
import { SubHeaderComponent } from '@supremegaming/ui';
import { RouterLinkActive, RouterLink, RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-atlas',
    templateUrl: './atlas.component.html',
    styleUrls: ['./atlas.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SubHeaderComponent, RouterLinkActive, RouterLink, RouterOutlet]
})
export class AtlasComponent {}
