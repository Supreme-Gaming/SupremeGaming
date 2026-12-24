import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-settings',
    templateUrl: './ark-settings.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class ArkSettingsComponent {}
