import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { HostServerRecord } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { HostServersService } from './host-servers.service';

describe('HostServersService', () => {
  let service: HostServersService;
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

    service = TestBed.inject(HostServersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lists registered hosts from the v2 API', () => {
    const hosts: HostServerRecord[] = [
      {
        id: 'host-1',
        agentId: 'agent-1',
        status: 'ready',
        hostname: 'box-1',
      },
    ];
    let result: HostServerRecord[] | undefined;

    service.getHosts().subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/hosts');

    expect(request.request.method).toBe('GET');
    request.flush(hosts);
    expect(result).toEqual(hosts);
  });
});
