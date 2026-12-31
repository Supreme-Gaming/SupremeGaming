import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ButtonComponent } from '../../../forms/components/button/button.component';
import { CardComponent } from '../../../layout/components/card/card.component';

@Component({
  selector: 'supremegaming-donation-method-selection',
  templateUrl: './donation-method-selection.component.html',
  styleUrls: ['./donation-method-selection.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ButtonComponent, CardComponent],
})
export class DonationMethodSelectionComponent {}
