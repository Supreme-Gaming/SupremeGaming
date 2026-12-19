import { ActivatedRouteSnapshot, DetachedRouteHandle, UrlSegment } from '@angular/router';

import { ReuseRouteStrategy } from './reuse-route.strategy';

describe('ReuseRouteStrategy', () => {
  let strategy: ReuseRouteStrategy;
  const handle = {} as DetachedRouteHandle;

  beforeEach(() => {
    strategy = new ReuseRouteStrategy();
  });

  it('detaches a route marked for reuse', () => {
    expect(strategy.shouldDetach(routeSnapshot(['games', 'ark', 'players'], true))).toBe(true);
  });

  it('leaves a route unmarked for reuse attached', () => {
    expect(strategy.shouldDetach(routeSnapshot(['games', 'ark', 'players'], false))).toBe(false);
  });

  it('stores and retrieves a detached handle for a reuse route', () => {
    const route = routeSnapshot(['games', 'ark', 'players'], true);

    strategy.store(route, handle);

    expect(strategy.shouldAttach(route)).toBe(true);
    expect(strategy.retrieve(route)).toBe(handle);
  });

  it('drops a stored handle when store receives null', () => {
    const route = routeSnapshot(['games', 'ark', 'players'], true);

    strategy.store(route, handle);
    strategy.store(route, null);

    expect(strategy.shouldAttach(route)).toBe(false);
    expect(strategy.retrieve(route)).toBeNull();
  });

  it('does not attach a stored handle when the route is not marked for reuse', () => {
    const stored = routeSnapshot(['games', 'ark', 'players'], true);
    const unmarked = routeSnapshot(['games', 'ark', 'players'], false);

    strategy.store(stored, handle);

    expect(strategy.shouldAttach(unmarked)).toBe(false);
  });
});

function routeSnapshot(paths: Array<string>, reuse: boolean): ActivatedRouteSnapshot {
  const snapshots = paths.map((path, index) => ({
    url: [new UrlSegment(path, {})],
    data: index === paths.length - 1 ? { reuse } : {},
    pathFromRoot: [] as Array<ActivatedRouteSnapshot>,
  }));

  for (const snapshot of snapshots) {
    snapshot.pathFromRoot = snapshots as Array<ActivatedRouteSnapshot>;
  }

  return snapshots[snapshots.length - 1] as ActivatedRouteSnapshot;
}
