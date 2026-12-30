import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ButtonComponent } from '../../../forms/components/button/button.component';

@Component({
  selector: 'supremegaming-donation-method-selection',
  templateUrl: './donation-method-selection.component.html',
  styleUrls: ['./donation-method-selection.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ButtonComponent],
})
export class DonationMethodSelectionComponent {}
