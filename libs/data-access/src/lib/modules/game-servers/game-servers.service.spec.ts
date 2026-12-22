import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  AdminGameServerRecord,
  CreateGameServerPayload,
  CreateGameServersPayload,
  RegisteredGameServer,
  UpdateGameServerPayload,
} from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { GameServersService } from './game-servers.service';

describe('GameServersService', () => {
  let service: GameServersService;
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

    service = TestBed.inject(GameServersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lists registered game servers from the v2 API', () => {
    const servers: RegisteredGameServer[] = [
      {
        id: 'server-1',
        host: 'host-1',
        port: 7777,
        rconport: 27020,
        game: 'ark-ascended',
        mapName: 'TheIsland_WP',
      },
    ];
    let result: RegisteredGameServer[] | undefined;

    service.getServers().subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/servers');

    expect(request.request.method).toBe('GET');
    request.flush(servers);
    expect(result).toEqual(servers);
  });

  it('creates a game server on the v2 API', () => {
    const payload: CreateGameServerPayload = {
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
    };
    const created: RegisteredGameServer = {
      id: 'server-1',
      host: payload.host,
      port: payload.port,
      rconport: payload.rconport,
      game: payload.game,
    };
    let result: RegisteredGameServer | undefined;

    service.createServer(payload).subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/servers');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush(created);
    expect(result).toEqual(created);
  });

  it('creates game servers in bulk on the v2 API', () => {
    const payload: CreateGameServersPayload = {
      servers: [
        {
          host: '507f191e810c19729de860ea',
          port: 57500,
          rconport: 57501,
          game: 'atlas',
          rconpass: 'secret',
          mapName: 'A1',
        },
      ],
    };
    const created: RegisteredGameServer[] = [
      {
        id: 'server-1',
        host: payload.servers[0].host,
        port: payload.servers[0].port,
        rconport: payload.servers[0].rconport,
        game: payload.servers[0].game,
        mapName: 'A1',
      },
    ];
    let result: RegisteredGameServer[] | undefined;

    service.createServers(payload).subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/servers/bulk');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush(created);
    expect(result).toEqual(created);
  });

  it('loads the admin game server record from the v2 API', () => {
    const server: AdminGameServerRecord = {
      id: 'server-1',
      host: 'host-1',
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
      shouldProcess: true,
    };
    let result: AdminGameServerRecord | undefined;

    service.getAdminServer('server-1').subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/servers/server-1/admin');

    expect(request.request.method).toBe('GET');
    request.flush(server);
    expect(result).toEqual(server);
  });

  it('updates a game server on the v2 API', () => {
    const payload: UpdateGameServerPayload = {
      port: 7778,
      rconpass: 'next-secret',
    };
    const updated: RegisteredGameServer = {
      id: 'server-1',
      host: 'host-1',
      port: 7778,
      rconport: 27020,
      game: 'ark-ascended',
    };
    let result: RegisteredGameServer | undefined;

    service.updateServer('server-1', payload).subscribe((value) => {
      result = value;
    });

    const request = http.expectOne('http://api/servers/server-1');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual(payload);
    request.flush(updated);
    expect(result).toEqual(updated);
  });
});
