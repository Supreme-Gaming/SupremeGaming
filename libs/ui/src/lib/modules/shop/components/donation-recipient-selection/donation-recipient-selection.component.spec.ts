import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayersService } from '@supremegaming/data-access';

import { DonationRecipientSelectionComponent } from './donation-recipient-selection.component';

describe('DonationRecipientSelectionComponent', () => {
  let component: DonationRecipientSelectionComponent;
  let fixture: ComponentFixture<DonationRecipientSelectionComponent>;
  let playersService: { searchPlayers: jest.Mock };

  beforeEach(async () => {
    playersService = {
      searchPlayers: jest.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterTestingModule, DonationRecipientSelectionComponent],
      providers: [{ provide: PlayersService, useValue: playersService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DonationRecipientSelectionComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
    fixture.detectChanges();
  });

  it('searches donation recipients with identified players', fakeAsync(() => {
    component.searchTerm.setValue('Ada');
    tick(500);

    expect(playersService.searchPlayers).toHaveBeenCalledWith('atlas', 'Ada', 0, true);
  }));

  it('uses EOS ID copy when the selected game is ark-ascended', () => {
    component.game = 'ark-ascended';
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(input.placeholder).toBe('Search by in-game name or EOS ID');
    expect(fixture.nativeElement.textContent).toContain('EOS ID');
    expect(fixture.nativeElement.textContent).not.toContain('Steam ID');
  });

  it('keeps Steam ID copy for atlas recipients', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(input.placeholder).toBe('Search by in-game name or Steam ID');
    expect(fixture.nativeElement.textContent).toContain('Steam ID');
  });

  it('keeps recipient search copy on a Helm field and input', () => {
    const text = fixture.nativeElement.textContent as string;
    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(text).toContain('Step 3');
    expect(text).toContain('Select Your Character');
    expect(text).toContain('Type to search for the recipient in-game character');
    expect(text).toContain('please contact an admin on Discord');
    expect(input).not.toBeNull();
    expect(input.placeholder).toBe('Search by in-game name or Steam ID');
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.search-container')).toBeNull();
  });
});
