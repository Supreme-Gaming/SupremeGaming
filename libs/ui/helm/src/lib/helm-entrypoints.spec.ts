import { HlmAlertImports } from './alert';
import { HlmBadgeImports } from './badge';
import { HlmFieldImports } from './field';
import { HlmInputImports } from './input';
import { HlmNavigationMenuImports } from './navigation-menu';
import { HlmSidebarImports } from './sidebar';
import { HlmTableImports } from './table';
import { HlmTabsImports } from './tabs';

describe('Helm Program C entrypoints', () => {
  it('exports the primitives later pages import', () => {
    expect(HlmNavigationMenuImports.length).toBeGreaterThan(0);
    expect(HlmSidebarImports.length).toBeGreaterThan(0);
    expect(HlmTabsImports.length).toBeGreaterThan(0);
    expect(HlmTableImports.length).toBeGreaterThan(0);
    expect(HlmInputImports.length).toBeGreaterThan(0);
    expect(HlmFieldImports.length).toBeGreaterThan(0);
    expect(HlmAlertImports.length).toBeGreaterThan(0);
    expect(HlmBadgeImports.length).toBeGreaterThan(0);
  });
});
