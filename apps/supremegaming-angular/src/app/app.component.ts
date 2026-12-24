import { Component, ChangeDetectionStrategy } from '@angular/core';

import { MetadataComponent } from '@supremegaming/common/ngx/core';

@Component({
    selector: 'sg-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AppComponent extends MetadataComponent {}
