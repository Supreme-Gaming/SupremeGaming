import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { ArkSupplyDropsService } from '@supremegaming/data-access';

import { ArkSupplyDropsComponent } from './ark-supply-drops.component';

describe('ArkSupplyDropsComponent', () => {
  let component: ArkSupplyDropsComponent;
  let fixture: ComponentFixture<ArkSupplyDropsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArkSupplyDropsComponent],
      providers: [
        {
          provide: ArkSupplyDropsService,
          useValue: {
            getSupplyDropTable: () =>
              of({
                items: [
                  {
                    SupplyCrateClassString: 'TSMOD_SupplyCrate_Level03_C',
                    ItemSets: [
                      {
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
              }),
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
              ]),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkSupplyDropsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('keeps supply drop copy and renders loot in a Helm table and card', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(text).toContain('Custom Supply Drop Table');
    expect(input.getAttribute('placeholder')).toBe('Begin typing to search for item');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('White Surface Drop (Level 3)');
    expect(text).toContain('Kibble (Dilo Egg)');
    expect(fixture.nativeElement.querySelector('.trailer-2')).toBeNull();
  }));
});
