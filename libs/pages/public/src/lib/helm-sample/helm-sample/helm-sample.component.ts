import { ChangeDetectionStrategy, Component } from '@angular/core';

import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmCardImports } from '@supremegaming/ui/helm/card';
import { HlmDialogImports } from '@supremegaming/ui/helm/dialog';

@Component({
  selector: 'supremegaming-helm-sample',
  templateUrl: './helm-sample.component.html',
  styleUrls: ['./helm-sample.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmButtonImports, HlmCardImports, HlmDialogImports],
})
export class HelmSampleComponent {}
