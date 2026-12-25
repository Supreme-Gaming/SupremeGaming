import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { HlmButton, provideBrnButtonConfig } from '../button';
import { HlmSidebarService } from './hlm-sidebar.service';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'button[hlmSidebarTrigger]',
	exportAs: 'hlmSidebarTrigger',
	providers: [provideBrnButtonConfig({ variant: 'ghost', size: 'icon-sm' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }],
	host: {
		'data-slot': 'sidebar-trigger',
		'data-sidebar': 'trigger',
		'(click)': '_onClick()',
	},
	template: `
		<span class="material-icons">view_sidebar</span>
		<span class="sr-only">{{ srOnlyText() }}</span>
	`,
})
export class HlmSidebarTrigger {
	private readonly _sidebarService = inject(HlmSidebarService);

	public readonly srOnlyText = input<string>('Toggle Sidebar');

	protected _onClick(): void {
		this._sidebarService.toggleSidebar();
	}
}
