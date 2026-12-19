import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';

import { PipesModule } from '@supremegaming/common/ngx/core';

import { UIFormsModule } from '../forms/forms.module';
import { DonationMethodSelectionComponent } from './components/donation-method-selection/donation-method-selection.component';
import { GamePlatformSelectionComponent } from './components/game-platform-selection/game-platform-selection.component';
import { DonationPackageSelectionComponent } from './components/donation-package-selection/donation-package-selection.component';
import { DonationRecipientSelectionComponent } from './components/donation-recipient-selection/donation-recipient-selection.component';
import { DonationSelectionsReviewComponent } from './components/donation-selections-review/donation-selections-review.component';
import { DonationConfirmStatusComponent } from './components/donation-confirm-status/donation-confirm-status.component';

@NgModule({
  imports: [CommonModule, UIFormsModule, RouterModule, PipesModule, ReactiveFormsModule],
  declarations: [
    DonationMethodSelectionComponent,
    GamePlatformSelectionComponent,
    DonationPackageSelectionComponent,
    DonationRecipientSelectionComponent,
    DonationSelectionsReviewComponent,
    DonationConfirmStatusComponent,
  ],
  exports: [
    DonationMethodSelectionComponent,
    GamePlatformSelectionComponent,
    DonationPackageSelectionComponent,
    DonationRecipientSelectionComponent,
    DonationSelectionsReviewComponent,
    DonationConfirmStatusComponent,
  ],
})
export class ShopModule {}
