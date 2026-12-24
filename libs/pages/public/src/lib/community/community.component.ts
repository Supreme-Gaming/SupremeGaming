import { Component, ChangeDetectionStrategy } from '@angular/core';
import { SubHeaderComponent } from '@supremegaming/ui';
import { RouterLinkActive, RouterLink, RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-community',
    templateUrl: './community.component.html',
    styleUrls: ['./community.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SubHeaderComponent, RouterLinkActive, RouterLink, RouterOutlet]
})
export class CommunityComponent {}
