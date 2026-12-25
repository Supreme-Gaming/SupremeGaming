import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SimplifiedArkSupplyDropTableCrate } from '@supremegaming/common/interfaces';

import { ArkLootCrateComponent } from './ark-loot-crate.component';

describe('ArkLootCrateComponent', () => {
  let component: ArkLootCrateComponent;
  let fixture: ComponentFixture<ArkLootCrateComponent>;

  const crate: SimplifiedArkSupplyDropTableCrate = {
    SupplyCrateClassString: 'White Surface Drop (Level 3)',
    ItemEntries: [
      {
        source: {
          EntryWeight: '1.0',
          ItemClassStrings: 'PrimalItemConsumable_Kibble_DiloEgg_C',
          MinQuantity: '1.0',
          MaxQuantity: '1.0',
          MinQuality: '1.0',
          MaxQuality: '1.0',
          bForceBlueprint: 'false',
          ChanceToBeBlueprintOverride: '0.000',
        },
        mapped: {
          ItemName: 'Kibble (Dilo Egg)',
          Type: 'Kibble',
          Class: 'PrimalItemConsumable_Kibble_DiloEgg',
        },
      },
      {
        source: {
          EntryWeight: '1.0',
          ItemClassStrings: 'PrimalItemAmmo_AdvancedBullet_C',
          MinQuantity: '2.0',
          MaxQuantity: '5.0',
          MinQuality: '1.0',
          MaxQuality: '1.0',
          bForceBlueprint: 'false',
          ChanceToBeBlueprintOverride: '0.000',
        },
        mapped: {
          ItemName: 'Advanced Bullet',
          Type: 'Ammunition',
          Class: 'PrimalItemAmmo_AdvancedBullet',
        },
      },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArkLootCrateComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkLootCrateComponent);
    component = fixture.componentInstance;
    component.crate = crate;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders crate and item text in a Helm table and card', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('White Surface Drop (Level 3)');
    expect(text).toContain('Quantity');
    expect(text).toContain('Category');
    expect(text).toContain('Name');
    expect(text).toContain('Kibble (Dilo Egg)');
    expect(text).toContain('Kibble');
    expect(text).toContain('Advanced Bullet');
    expect(text).toContain('Ammunition');
    expect(text).toContain('1');
    expect(text).toContain('2-5');
  });
});
