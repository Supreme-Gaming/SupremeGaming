import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-conan-mods',
    templateUrl: './conan-mods.component.html',
    styleUrls: ['./conan-mods.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class ConanModsComponent {}
