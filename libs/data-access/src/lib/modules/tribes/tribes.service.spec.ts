import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { TribesService } from './tribes.service';

describe('TribesService', () => {
  let service: TribesService;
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

    service = TestBed.inject(TribesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('requests a game page when the term is blank', () => {
    service.searchTribes('ark-ascended', ' ').subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/tribes');

    expect(request.request.params.get('game')).toBe('ark-ascended');
    expect(request.request.params.has('q')).toBe(false);
    expect(request.request.params.has('offset')).toBe(false);
    expect(request.request.params.has('limit')).toBe(false);
    request.flush([]);
  });

  it('sends one q page for a typed term', () => {
    service.searchTribes('ark-ascended', ' Alpha ', 25).subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/tribes');

    expect(request.request.params.get('game')).toBe('ark-ascended');
    expect(request.request.params.get('q')).toBe('Alpha');
    expect(request.request.params.get('offset')).toBe('25');
    expect(request.request.params.has('limit')).toBe(false);
    request.flush([]);
  });

  it('searches atlas companies on the v2 tribes collection', () => {
    service.searchTribes('atlas', ' Company ', 25).subscribe();

    const request = http.expectOne((call) => call.url === 'http://api/tribes');

    expect(request.request.params.get('game')).toBe('atlas');
    expect(request.request.params.get('q')).toBe('Company');
    expect(request.request.params.get('offset')).toBe('25');
    request.flush([]);
  });
});
