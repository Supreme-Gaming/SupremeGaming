import { ChangeDetectionStrategy, Component } from '@angular/core';
import { classes } from '../utils';

@Component({
	selector: 'hlm-dropdown-menu-radio-indicator',
	exportAs: 'hlmDropdownMenuRadioIndicator',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'dropdown-menu-radio-item-indicator' },
	template: `
		<span class="material-icons">check</span>
	`,
})
export class HlmDropdownMenuRadioIndicator {
	constructor() {
		classes(
			() =>
				'absolute end-2 flex items-center justify-center [&_ng-icon]:text-[length:--spacing(4)] pointer-events-none opacity-0 group-data-checked/dropdown-menu-radio:opacity-100',
		);
	}
}
