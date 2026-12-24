import { Component, ChangeDetectionStrategy } from '@angular/core';

import { HlmNavigationMenuImports } from '@supremegaming/ui/helm/navigation-menu';

@Component({
    selector: 'supremegaming-sub-header',
    templateUrl: './sub-header.component.html',
    styleUrls: ['./sub-header.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [HlmNavigationMenuImports],
})
export class SubHeaderComponent {}
