import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { enableProdMode, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import * as WebFont from 'webfontloader';

import { AuthModule } from '@supremegaming/common/ngx/auth';
import { EnvironmentModule, metadata } from '@supremegaming/common/ngx/core';

import { AppRoutingModule } from './app/app-routing.module';
import { AppComponent } from './app/app.component';
import { environment } from './environments/environment';

WebFont.load({
  google: {
    families: [
      'Material Icons',
      'Material Icons Outlined',
      'Poppins:300,400,500',
      'Public Sans:300,400,500,600',
      'Roboto Flex:400,500,600',
      'Roboto Mono:400,500',
    ],
  },
  custom: {
    families: ['Marvin Visions'],
    urls: ['assets/fonts/MarvinVisions.css'],
  },
});

if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    importProvidersFrom(
      BrowserModule,
      BrowserAnimationsModule,
      AppRoutingModule,
      EnvironmentModule.forRoot({ ...environment, metadata }),
      AuthModule.forRoot()
    ),
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
  ],
}).catch((err) => console.error(err));
