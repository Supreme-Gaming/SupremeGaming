import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-mods',
    templateUrl: './atlas-mods.component.html',
    styleUrls: ['./atlas-mods.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class AtlasModsComponent {}
