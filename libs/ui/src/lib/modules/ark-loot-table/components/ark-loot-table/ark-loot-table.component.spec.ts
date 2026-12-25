import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { ArkSupplyDropsService } from '@supremegaming/data-access';

import { ArkLootTableComponent } from './ark-loot-table.component';

describe('ArkLootTableComponent', () => {
  let component: ArkLootTableComponent;
  let fixture: ComponentFixture<ArkLootTableComponent>;

  const lootTable = {
    items: [
      {
        SupplyCrateClassString: 'TSMOD_SupplyCrate_Level03_C',
        MinItemSets: '2',
        MaxItemSets: '4',
        NumItemSetsPower: '1.0',
        bSetsRandomWithoutReplacement: 'true',
        ItemSets: [
          {
            MinNumItems: '1',
            MaxNumItems: '2',
            NumItemsPower: '1.0',
            SetWeight: '1.00',
            bItemsRandomWithoutReplacement: 'true',
            ItemEntries: [
              {
                EntryWeight: '1.0',
                ItemClassStrings: 'PrimalItemConsumable_Kibble_DiloEgg_C',
                MinQuantity: '1.0',
                MaxQuantity: '1.0',
                MinQuality: '1.0',
                MaxQuality: '1.0',
                bForceBlueprint: 'false',
                ChanceToBeBlueprintOverride: '0.000',
              },
            ],
          },
        ],
      },
      {
        SupplyCrateClassString: 'TSMOD_SupplyCrate_Level03_Double_C',
        MinItemSets: '2',
        MaxItemSets: '4',
        NumItemSetsPower: '1.0',
        bSetsRandomWithoutReplacement: 'true',
        ItemSets: [
          {
            MinNumItems: '1',
            MaxNumItems: '2',
            NumItemsPower: '1.0',
            SetWeight: '1.00',
            bItemsRandomWithoutReplacement: 'true',
            ItemEntries: [
              {
                EntryWeight: '1.0',
                ItemClassStrings: 'PrimalItemConsumable_Kibble_DiloEgg_C',
                MinQuantity: '1.0',
                MaxQuantity: '1.0',
                MinQuality: '1.0',
                MaxQuality: '1.0',
                bForceBlueprint: 'false',
                ChanceToBeBlueprintOverride: '0.000',
              },
            ],
          },
        ],
      },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArkLootTableComponent],
      providers: [
        {
          provide: ArkSupplyDropsService,
          useValue: {
            getSupplyDropTable: () => of(lootTable),
            getArkItemDictionary: () =>
              of([
                {
                  ItemName: 'Kibble (Dilo Egg)',
                  Type: 'Kibble',
                  Class: 'PrimalItemConsumable_Kibble_DiloEgg',
                },
              ]),
            getArkSupplyCrateNames: () =>
              of([
                {
                  classString: 'TSMOD_SupplyCrate_Level03_C',
                  name: 'White Surface Drop (Level 3)',
                },
                {
                  classString: 'TSMOD_SupplyCrate_Level03_Double_C',
                  name: 'White Surface Drop Double (Level 3)',
                },
              ]),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkLootTableComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('keeps the loot search placeholder on a Helm input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(input.getAttribute('placeholder')).toBe('Begin typing to search for item');
    expect(fixture.nativeElement.querySelector('.search-container')).toBeNull();
  });

  it('shows loading copy before crate data arrives', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Crunching numbers....');
  });

  it('renders crate and item text in a Helm table and card', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('White Surface Drop (Level 3)');
    expect(text).toContain('Quantity');
    expect(text).toContain('Category');
    expect(text).toContain('Name');
    expect(text).toContain('Kibble (Dilo Egg)');
    expect(text).toContain('Kibble');
    expect(text).not.toContain('White Surface Drop Double (Level 3)');
  }));

  it('keeps empty copy when search matches no items', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    input.value = 'no-such-loot-item';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain("There's nothing here Jim...");
  }));
});
