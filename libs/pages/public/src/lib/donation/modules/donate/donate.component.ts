import { Component, ChangeDetectionStrategy } from '@angular/core';
import { DonationMethodSelectionComponent } from '@supremegaming/ui';
import { RouterLinkActive, RouterLink } from '@angular/router';

@Component({
    selector: 'supremegaming-donate',
    templateUrl: './donate.component.html',
    styleUrls: ['./donate.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DonationMethodSelectionComponent, RouterLinkActive, RouterLink]
})
export class DonateComponent {}
