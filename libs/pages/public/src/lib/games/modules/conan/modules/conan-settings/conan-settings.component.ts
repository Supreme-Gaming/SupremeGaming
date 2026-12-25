import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-conan-settings',
    templateUrl: './conan-settings.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class ConanSettingsComponent {}
