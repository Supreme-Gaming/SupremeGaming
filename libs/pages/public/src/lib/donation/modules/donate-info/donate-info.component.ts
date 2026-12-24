import { Component, ChangeDetectionStrategy } from '@angular/core';

import { HlmCardImports } from '@supremegaming/ui/helm/card';

@Component({
    selector: 'supremegaming-donate-info',
    templateUrl: './donate-info.component.html',
    styleUrls: ['./donate-info.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [HlmCardImports]
})
export class DonateInfoComponent {}
