import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { pluck } from 'rxjs/operators';

@Component({
    selector: 'supremegaming-atlas-company-details',
    templateUrl: './atlas-company-details.component.html',
    styleUrls: ['./atlas-company-details.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AtlasCompanyDetailsComponent implements OnInit {
  public tribeId: Observable<string>;

  constructor(public route: ActivatedRoute) {}

  public ngOnInit(): void {
    this.tribeId = this.route.params.pipe(pluck('id'));
  }
}
