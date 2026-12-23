import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { PlayersService } from './players.service';

describe('PlayersService', () => {
  let service: PlayersService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: (key: string) => (key === 'v2ApiUrl' ? 'http://api' : 'http://legacy'),
          },
        },
      ],
    });

    service = TestBed.inject(PlayersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('requests a game page when the term is blank', () => {
    service.searchPlayers('ark-evolved', '   ').subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/players');

    expect(request.request.params.get('game')).toBe('ark-evolved');
    expect(request.request.params.has('q')).toBe(false);
    expect(request.request.params.has('offset')).toBe(false);
    expect(request.request.params.has('limit')).toBe(false);
    expect(request.request.params.has('identified')).toBe(false);
    request.flush([]);
  });

  it('sends one q page for a typed term', () => {
    service.searchPlayers('ark-evolved', ' Ada ', 25).subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/players');

    expect(request.request.params.get('game')).toBe('ark-evolved');
    expect(request.request.params.get('q')).toBe('Ada');
    expect(request.request.params.get('offset')).toBe('25');
    expect(request.request.params.has('limit')).toBe(false);
    expect(request.request.params.has('identified')).toBe(false);
    request.flush([]);
  });

  it('searches atlas players on the v2 players collection', () => {
    service.searchPlayers('atlas', ' Pathfinder ', 25).subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/players');

    expect(request.request.params.get('game')).toBe('atlas');
    expect(request.request.params.get('q')).toBe('Pathfinder');
    expect(request.request.params.get('offset')).toBe('25');
    expect(request.request.params.has('identified')).toBe(false);
    request.flush([]);
  });

  it('omits identified on explorer search', () => {
    service.searchPlayers('atlas', 'Ada').subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/players');

    expect(request.request.params.has('identified')).toBe(false);
    request.flush([]);
  });

  it('sends identified=true when searchPlayers is asked for identified players', () => {
    service.searchPlayers('atlas', 'Ada', 0, true).subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/players');

    expect(request.request.params.get('game')).toBe('atlas');
    expect(request.request.params.get('q')).toBe('Ada');
    expect(request.request.params.get('identified')).toBe('true');
    request.flush([]);
  });
});
