import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { IntegrationRecord, UpsertIntegrationPayload } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { IntegrationsService } from './integrations.service';

const upsertPayload: UpsertIntegrationPayload = {
  type: 'mariadb',
  host: 'host.docker.internal',
  port: 3307,
  username: 'root',
  password: 'localdev',
  database: 'asa_shop',
};

const record: IntegrationRecord = {
  key: 'asa-donations',
  type: 'mariadb',
  host: upsertPayload.host,
  port: upsertPayload.port,
  username: upsertPayload.username,
  database: upsertPayload.database,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

describe('IntegrationsService', () => {
  let service: IntegrationsService;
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

    service = TestBed.inject(IntegrationsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lists integrations from the v2 API', () => {
    let result: IntegrationRecord[] | undefined;

    service.list().subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/integrations');

    expect(request.request.method).toBe('GET');
    request.flush([record]);
    expect(result).toEqual([record]);
  });

  it('loads one integration from the v2 API', () => {
    let result: IntegrationRecord | undefined;

    service.get('asa-donations').subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/integrations/asa-donations');

    expect(request.request.method).toBe('GET');
    request.flush(record);
    expect(result).toEqual(record);
  });

  it('saves an integration on the v2 API', () => {
    let result: IntegrationRecord | undefined;

    service.save('asa-donations', upsertPayload).subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/integrations/asa-donations');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(upsertPayload);
    request.flush(record);
    expect(result).toEqual(record);
  });

  it('tests an integration connection on the v2 API', () => {
    let completed = false;

    service.test('asa-donations', upsertPayload).subscribe(() => {
      completed = true;
    });

    const request = http.expectOne('http://api/integrations/asa-donations/test');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(upsertPayload);
    request.flush(null);
    expect(completed).toBe(true);
  });

  it('deletes an integration on the v2 API', () => {
    let completed = false;

    service.remove('asa-donations').subscribe(() => {
      completed = true;
    });

    const request = http.expectOne('http://api/integrations/asa-donations');

    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect(completed).toBe(true);
  });
});
