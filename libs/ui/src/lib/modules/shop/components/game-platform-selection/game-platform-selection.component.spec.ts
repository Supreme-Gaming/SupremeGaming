import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { DonationService } from '@supremegaming/data-access';

import { GamePlatformSelectionComponent } from './game-platform-selection.component';

describe('GamePlatformSelectionComponent', () => {
  let component: GamePlatformSelectionComponent;
  let fixture: ComponentFixture<GamePlatformSelectionComponent>;
  let donationGames: jest.Mock;

  beforeEach(async () => {
    donationGames = jest.fn().mockReturnValue(
      of([
        { game: 'atlas', connectorKey: 'atlas-donations' },
        { game: 'ark-evolved', connectorKey: 'ase-donations' },
      ])
    );

    await TestBed.configureTestingModule({
      imports: [CommonModule, GamePlatformSelectionComponent],
      providers: [{ provide: DonationService, useValue: { donationGames } }],
    }).compileComponents();

    fixture = TestBed.createComponent(GamePlatformSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders only enabled donation games including ASA', () => {
    component.games = [
      { name: 'ATLAS', iconPath: 'assets/images/games/atlas.png', game: 'atlas' },
      { name: 'ARK: Survival Ascended', iconPath: 'assets/images/games/ark-asa.png', game: 'ark-ascended' },
    ];
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('ARK: Survival Ascended');
    expect(fixture.nativeElement.textContent).not.toContain('Ark');
  });

  it('loads enabled donation games from DonationService including ASA', () => {
    donationGames.mockReturnValue(
      of([
        { game: 'atlas', connectorKey: 'atlas-donations' },
        { game: 'ark-ascended', connectorKey: 'asa-donations' },
      ])
    );

    fixture = TestBed.createComponent(GamePlatformSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(donationGames).toHaveBeenCalled();
    expect(text).toContain('ATLAS');
    expect(text).toContain('ARK: Survival Ascended');
    expect(text).not.toContain('Ark');
  });

  it('uses the shared public card component for game choices', () => {
    component.games = [{ name: 'ATLAS', iconPath: 'assets/images/games/atlas.png', game: 'atlas' }];
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.game-card');

    expect(card).not.toBeNull();
    expect(card.classList).toContain('hover');
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });

  it('shows no cards when no donation games are enabled', () => {
    donationGames.mockReturnValue(of([]));

    fixture = TestBed.createComponent(GamePlatformSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.game-card').length).toBe(0);
  });

  it('leaves games empty when donationGames fails', () => {
    donationGames.mockReturnValue(throwError(() => new Error('donation games unavailable')));

    fixture = TestBed.createComponent(GamePlatformSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.games).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('.game-card').length).toBe(0);
  });
});
