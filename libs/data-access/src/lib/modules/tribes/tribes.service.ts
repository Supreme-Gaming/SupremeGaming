import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map, pluck } from 'rxjs/operators';

import { SupremeGamingEnvironment, GameServerTribesResponse, TribeLookup } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { legacyTribeToLookup } from '../../utilities/legacy-lookup/legacy-lookup';

const SEARCH_TERM_LIMIT = 80;

interface TribeListQuery {
  game: string;
  q?: string;
  offset?: number;
}

@Injectable({
  providedIn: 'root',
})
export class TribesService {
  private resourceUrl = `${this.env.value<SupremeGamingEnvironment, string>('legacyApiUrl')}/tribes`;
  private v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/tribes`;

  constructor(private readonly http: HttpClient, private readonly env: EnvironmentService) {}

  public getTribe(id: string): Observable<TribeLookup> {
    return this.http.get<TribeLookup>(`${this.v2Url}/${id}`);
  }

  public searchTribes(game: string, term: string, offset = 0): Observable<Array<TribeLookup>> {
    const q = term.trim().slice(0, SEARCH_TERM_LIMIT);

    return this.getTribes({
      game,
      q: q.length > 0 ? q : undefined,
      offset: offset > 0 ? offset : undefined,
    });
  }

  public searchTribesForGame(game: string, term: string): Observable<Array<TribeLookup>> {
    const url = this.getQueryEndpointForGame(game);

    return this.http.get<GameServerTribesResponse>(`${url}/${term}`).pipe(
      pluck('data'),
      map((tribes) => tribes.map((tribe) => legacyTribeToLookup(tribe, game)))
    );
  }

  /**
   * Returns a prepared URL to query a specific game. The returned URL
   * only needs to have the search term appended to it as another URL segment.
   */
  private getQueryEndpointForGame(game: string) {
    return `${this.resourceUrl}/${game}/q`;
  }

  private getTribes(query: TribeListQuery): Observable<Array<TribeLookup>> {
    return this.http.get<Array<TribeLookup>>(this.v2Url, { params: toParams(query) });
  }
}

function toParams(query: TribeListQuery): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params = params.set(key, String(value));
    }
  }

  return params;
}
