import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ArkLootCrateComponent } from './ark-loot-crate.component';

describe('ArkLootCrateComponent', () => {
  let component: ArkLootCrateComponent;
  let fixture: ComponentFixture<ArkLootCrateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArkLootCrateComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkLootCrateComponent);
    component = fixture.componentInstance;
    component.crate = {
      SupplyCrateClassString: 'Supply Crate',
      ItemEntries: [],
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the shared public card component for the loot table', () => {
    component.crate = {
      SupplyCrateClassString: 'Supply Crate',
      ItemEntries: [],
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('supremegaming-card')).not.toBeNull();
  });
});
