import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-rules',
    templateUrl: './atlas-rules.component.html',
    styleUrls: ['./atlas-rules.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class AtlasRulesComponent {}
