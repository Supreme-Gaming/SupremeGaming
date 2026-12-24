import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-space-engineers-rules',
    templateUrl: './space-engineers-rules.component.html',
    styleUrls: ['./space-engineers-rules.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class SpaceEngineersRulesComponent {}
