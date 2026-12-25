import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLinkActive, RouterLink } from '@angular/router';

import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmCardImports } from '@supremegaming/ui/helm/card';

@Component({
    selector: 'supremegaming-donation-method-selection',
    templateUrl: './donation-method-selection.component.html',
    styleUrls: ['./donation-method-selection.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLinkActive, RouterLink, HlmButtonImports, HlmCardImports]
})
export class DonationMethodSelectionComponent {}
