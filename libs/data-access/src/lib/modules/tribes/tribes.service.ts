import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { map, pluck } from 'rxjs/operators';

import { SupremeGamingEnvironment, GameServerTribesResponse, TribeLookup } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx';

import { tribeSearchRequests, TribeSearchRequest } from './tribe-search-requests';

const TRIBE_SEARCH_LIMIT = 50;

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

  public searchTribes(game: string, term: string): Observable<Array<TribeLookup>> {
    const requests = tribeSearchRequests(game, term);

    if (requests.length === 0) {
      return of([]);
    }

    return forkJoin(requests.map((request) => this.getTribes(request))).pipe(
      map((groups) => mergeById(groups).slice(0, TRIBE_SEARCH_LIMIT))
    );
  }

  public searchTribesForGame(game: string, term: string) {
    const url = this.getQueryEndpointForGame(game);

    return this.http.get<GameServerTribesResponse>(`${url}/${term}`).pipe(pluck('data'));
  }

  /**
   * Returns a prepared URL to query a specific game. The returned URL
   * only needs to have the search term appended to it as another URL segment.
   */
  private getQueryEndpointForGame(game: string) {
    return `${this.resourceUrl}/${game}/q`;
  }

  private getTribes(query: TribeSearchRequest): Observable<Array<TribeLookup>> {
    let params = new HttpParams();

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        params = params.set(key, String(value));
      }
    }

    return this.http.get<Array<TribeLookup>>(this.v2Url, { params });
  }
}

function mergeById(groups: Array<Array<TribeLookup>>): Array<TribeLookup> {
  const tribes = new Map<string, TribeLookup>();

  for (const group of groups) {
    for (const tribe of group) {
      if (!tribes.has(tribe.id)) {
        tribes.set(tribe.id, tribe);
      }
    }
  }

  return [...tribes.values()];
}
