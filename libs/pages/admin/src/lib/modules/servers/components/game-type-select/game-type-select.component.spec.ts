import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

import { AdminGameTypeSelectComponent } from './game-type-select.component';

describe('AdminGameTypeSelectComponent', () => {
  let fixture: ComponentFixture<AdminGameTypeSelectComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, AdminGameTypeSelectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminGameTypeSelectComponent);
    fixture.detectChanges();
  });

  it('lists the same game options as create', () => {
    const labels = Array.from(fixture.nativeElement.querySelectorAll('option')).map(
      (option: HTMLOptionElement) => option.textContent
    );

    expect(fixture.nativeElement.querySelector('hlm-native-select, [data-slot="native-select"]')).toBeTruthy();
    expect(labels).toEqual(['Select a game', 'ARK: Survival Ascended', 'ARK: Survival Evolved', 'Atlas']);
  });

  it('emits the selected game', () => {
    const emitted: string[] = [];
    fixture.componentInstance.valueChange.subscribe((value) => emitted.push(value));

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    select.value = 'atlas';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(emitted).toEqual(['atlas']);
  });
});
