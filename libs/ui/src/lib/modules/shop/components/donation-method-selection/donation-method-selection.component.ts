import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLinkActive, RouterLink } from '@angular/router';

@Component({
    selector: 'supremegaming-donation-method-selection',
    templateUrl: './donation-method-selection.component.html',
    styleUrls: ['./donation-method-selection.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLinkActive, RouterLink]
})
export class DonationMethodSelectionComponent {}
