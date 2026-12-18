import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { map, pluck } from 'rxjs/operators';

import { EnvironmentService } from '@supremegaming/common/ngx';
import { GameServerPlayer, GameServerPlayersResponse, PlayerLookup, SupremeGamingEnvironment } from '@supremegaming/common/interfaces';

import { playerSearchRequests, PlayerSearchRequest } from './player-search-requests';

const PLAYER_SEARCH_LIMIT = 50;

@Injectable({
  providedIn: 'root',
})
export class PlayersService {
  private resourceUrl = `${this.env.value<SupremeGamingEnvironment, string>('legacyApiUrl')}/players`;
  private v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/players`;

  constructor(private env: EnvironmentService, private http: HttpClient) {}

  public getPlayer(id: string): Observable<PlayerLookup> {
    return this.http.get<PlayerLookup>(`${this.v2Url}/${id}`);
  }

  public searchPlayers(game: string | undefined, term: string): Observable<Array<PlayerLookup>> {
    return this.search(playerSearchRequests(game, term));
  }

  public searchPlayersBySteamId(game: string, steamId: string): Observable<Array<PlayerLookup>> {
    return this.getPlayers({ game, steamId });
  }

  public searchPlayersForGame(game: string, term: string, sortByLastOnline?: boolean): Observable<Array<GameServerPlayer>> {
    const url = this.getQueryEndpointForGame(game);

    return this.http.get<GameServerPlayersResponse>(`${url}/${term}`).pipe(
      pluck('data'),
      map((players) => {
        if (sortByLastOnline) {
          return players.sort((a, b) => {
            return b.FileUpdated - a.FileUpdated;
          });
        } else {
          return players;
        }
      })
    );
  }

  /**
   * Returns a prepared URL to query a specific game. The returned URL
   * only needs to have the search term appended to it as another URL segment.
   */
  private getQueryEndpointForGame(game: string) {
    return `${this.resourceUrl}/${game}/q`;
  }

  private search(requests: PlayerSearchRequest[]): Observable<Array<PlayerLookup>> {
    if (requests.length === 0) {
      return of([]);
    }

    return forkJoin(requests.map((request) => this.getPlayers(request))).pipe(
      map((groups) => mergeById(groups).sort(byFileUpdated).slice(0, PLAYER_SEARCH_LIMIT))
    );
  }

  private getPlayers(query: PlayerSearchRequest): Observable<Array<PlayerLookup>> {
    return this.http.get<Array<PlayerLookup>>(this.v2Url, { params: toParams(query) });
  }
}

function toParams(query: PlayerSearchRequest): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params = params.set(key, String(value));
    }
  }

  return params;
}

function mergeById(groups: Array<Array<PlayerLookup>>): Array<PlayerLookup> {
  const players = new Map<string, PlayerLookup>();

  for (const group of groups) {
    for (const player of group) {
      if (!players.has(player.id)) {
        players.set(player.id, player);
      }
    }
  }

  return [...players.values()];
}

function byFileUpdated(left: PlayerLookup, right: PlayerLookup): number {
  return (right.fileUpdated ?? '').localeCompare(left.fileUpdated ?? '');
}
