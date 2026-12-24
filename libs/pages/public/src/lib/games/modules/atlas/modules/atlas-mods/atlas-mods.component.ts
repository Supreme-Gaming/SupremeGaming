import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-mods',
    templateUrl: './atlas-mods.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class AtlasModsComponent {}
