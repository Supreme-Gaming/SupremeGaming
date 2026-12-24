import { Component, ChangeDetectionStrategy } from '@angular/core';
import { SubHeaderComponent } from '@supremegaming/ui';
import { RouterLinkActive, RouterLink, RouterOutlet } from '@angular/router';

@Component({
    selector: 'supremegaming-donation',
    templateUrl: './donation.component.html',
    styleUrls: ['./donation.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SubHeaderComponent, RouterLinkActive, RouterLink, RouterOutlet]
})
export class DonationComponent {}
