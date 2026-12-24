import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-community-support',
    templateUrl: './community-support.component.html',
    styleUrls: ['./community-support.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class CommunitySupportComponent {}
