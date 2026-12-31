import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { MetadataComponent } from '@supremegaming/common/ngx/core';
import { HeaderComponent } from '@supremegaming/ui';

@Component({
    selector: 'sg-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [HeaderComponent, RouterOutlet]
})
export class AppComponent extends MetadataComponent {}
