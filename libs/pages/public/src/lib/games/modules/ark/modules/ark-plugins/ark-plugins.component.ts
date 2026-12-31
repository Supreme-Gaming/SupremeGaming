import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-plugins',
    templateUrl: './ark-plugins.component.html',
    styleUrls: ['./ark-plugins.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class ArkPluginsComponent {}
