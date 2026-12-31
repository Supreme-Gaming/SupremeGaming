import { Component, ChangeDetectionStrategy } from '@angular/core';
import { DonationMethodSelectionComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-donate',
    templateUrl: './donate.component.html',
    styleUrls: ['./donate.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DonationMethodSelectionComponent]
})
export class DonateComponent {}
