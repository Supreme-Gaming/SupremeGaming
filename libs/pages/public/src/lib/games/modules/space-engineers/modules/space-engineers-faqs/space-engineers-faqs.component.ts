import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ContentFragmentComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-space-engineers-faqs',
    templateUrl: './space-engineers-faqs.component.html',
    styleUrls: ['./space-engineers-faqs.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ContentFragmentComponent]
})
export class SpaceEngineersFAQsComponent {}
