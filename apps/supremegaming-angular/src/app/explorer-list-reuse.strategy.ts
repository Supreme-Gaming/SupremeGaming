import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, DetachedRouteHandle, RouteReuseStrategy } from '@angular/router';

@Injectable()
export class ExplorerListReuseStrategy implements RouteReuseStrategy {
  private readonly handles = new Map<string, DetachedRouteHandle>();

  public shouldDetach(route: ActivatedRouteSnapshot): boolean {
    return route.data.reuse === true;
  }

  public store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
    const key = routeKey(route);

    if (handle) {
      this.handles.set(key, handle);
      return;
    }

    this.handles.delete(key);
  }

  public shouldAttach(route: ActivatedRouteSnapshot): boolean {
    return route.data.reuse === true && this.handles.has(routeKey(route));
  }

  public retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
    return this.handles.get(routeKey(route)) ?? null;
  }

  public shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
    return future.routeConfig === current.routeConfig;
  }
}

function routeKey(route: ActivatedRouteSnapshot): string {
  return route.pathFromRoot
    .flatMap((snapshot) => snapshot.url.map((segment) => segment.path))
    .filter((segment) => segment.length > 0)
    .join('/');
}
