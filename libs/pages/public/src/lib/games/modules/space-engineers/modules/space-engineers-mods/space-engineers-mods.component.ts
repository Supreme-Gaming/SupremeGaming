import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-space-engineers-mods',
    templateUrl: './space-engineers-mods.component.html',
    styleUrls: ['./space-engineers-mods.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class SpaceEngineersModsComponent {}
