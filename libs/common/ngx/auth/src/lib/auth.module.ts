import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ModuleWithProviders, NgModule, inject, provideAppInitializer } from '@angular/core';

import { AuthInterceptor } from './session/auth.interceptor';
import { SessionLifecycle } from './session/session-lifecycle.service';

@NgModule({
  imports: [CommonModule],
})
export class AuthModule {
  public static forRoot(): ModuleWithProviders<AuthModule> {
    return {
      ngModule: AuthModule,
      providers: [
        provideAppInitializer(() => inject(SessionLifecycle).bootstrap()),
        {
          provide: HTTP_INTERCEPTORS,
          multi: true,
          useClass: AuthInterceptor,
        },
      ],
    };
  }
}
