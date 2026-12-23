import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map, pluck } from 'rxjs/operators';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { GameServerPlayersResponse, PlayerLookup, SupremeGamingEnvironment } from '@supremegaming/common/interfaces';

import { legacyPlayerToLookup } from '../../utilities/legacy-lookup/legacy-lookup';

const SEARCH_TERM_LIMIT = 80;

interface PlayerListQuery {
  game?: string;
  q?: string;
  steamId?: string;
  offset?: number;
  limit?: number;
  identified?: boolean;
}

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

  public searchPlayers(
    game: string | undefined,
    term: string,
    offset = 0,
    identified = false
  ): Observable<Array<PlayerLookup>> {
    const q = term.trim().slice(0, SEARCH_TERM_LIMIT);

    return this.getPlayers({
      game,
      q: q.length > 0 ? q : undefined,
      offset: offset > 0 ? offset : undefined,
      identified: identified ? true : undefined,
    });
  }

  public searchPlayersBySteamId(game: string, steamId: string): Observable<Array<PlayerLookup>> {
    return this.getPlayers({ game, steamId, limit: 50 });
  }

  public searchPlayersForGame(game: string, term: string, sortByLastOnline?: boolean): Observable<Array<PlayerLookup>> {
    const url = this.getQueryEndpointForGame(game);

    return this.http.get<GameServerPlayersResponse>(`${url}/${term}`).pipe(
      pluck('data'),
      map((players) => {
        const ordered = sortByLastOnline
          ? players.sort((a, b) => {
              return b.FileUpdated - a.FileUpdated;
            })
          : players;

        return ordered.map((player) => legacyPlayerToLookup(player, game));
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

  private getPlayers(query: PlayerListQuery): Observable<Array<PlayerLookup>> {
    return this.http.get<Array<PlayerLookup>>(this.v2Url, { params: toParams(query) });
  }
}

function toParams(query: PlayerListQuery): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params = params.set(key, String(value));
    }
  }

  return params;
}
