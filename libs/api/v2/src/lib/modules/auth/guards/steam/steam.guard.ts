import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { isObservable, lastValueFrom, Observable } from 'rxjs';

import { AuthReturnStore } from '../../auth-return.store';

@Injectable()
export class SteamGuard extends AuthGuard('steam') {
  constructor(private readonly returns: AuthReturnStore) {
    super();
  }

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ path?: string; query?: { returnTo?: string | string[] } }>();
    const response = context.switchToHttp().getResponse();

    if (request.path?.endsWith('/auth/steam')) {
      await this.returns.rememberFromRequest(request, response);
    }

    return this.activate(super.canActivate(context));
  }

  private activate(result: boolean | Promise<boolean> | Observable<boolean>): Promise<boolean> {
    if (typeof result === 'boolean') {
      return Promise.resolve(result);
    }

    if (isObservable(result)) {
      return lastValueFrom(result);
    }

    return result;
  }
}
