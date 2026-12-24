import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TribeSearchListComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-company-list',
    templateUrl: './atlas-company-list.component.html',
    styleUrls: ['./atlas-company-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TribeSearchListComponent]
})
export class AtlasCompanyListComponent {}
