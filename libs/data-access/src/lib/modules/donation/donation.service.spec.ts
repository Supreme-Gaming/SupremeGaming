import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { DonationGameAvailability } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { DonationService } from './donation.service';

describe('DonationService', () => {
  let service: DonationService;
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

    service = TestBed.inject(DonationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('loads donation game availability from the v2 API', () => {
    const games: DonationGameAvailability[] = [
      { game: 'ark-ascended', integrationKey: 'asa-donations' },
    ];
    let result: DonationGameAvailability[] | undefined;

    service.donationGames().subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/payments/donation-games');

    expect(request.request.method).toBe('GET');
    request.flush(games);
    expect(result).toEqual(games);
  });
});
