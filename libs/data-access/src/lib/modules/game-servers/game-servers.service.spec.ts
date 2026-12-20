import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CreateGameServerPayload, RegisteredGameServer } from '@supremegaming/common/interfaces';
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
});
