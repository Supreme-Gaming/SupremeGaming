import { Component, ChangeDetectionStrategy } from '@angular/core';
import { DonationConfirmStatusComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-donate-status',
    templateUrl: './donate-status.component.html',
    styleUrls: ['./donate-status.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DonationConfirmStatusComponent]
})
export class DonateStatusComponent {}
