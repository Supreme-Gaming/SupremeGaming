import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-settings',
    templateUrl: './atlas-settings.component.html',
    styleUrls: ['./atlas-settings.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class AtlasSettingsComponent {}
