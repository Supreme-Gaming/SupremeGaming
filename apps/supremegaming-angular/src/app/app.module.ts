import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

import * as WebFont from 'webfontloader';

import { AuthModule } from '@supremegaming/common/ngx/auth';
import { EnvironmentModule, metadata } from '@supremegaming/common/ngx/core';
import { UiSkeletonModule } from '@supremegaming/ui';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { environment } from '../environments/environment';

WebFont.load({
  google: {
    families: ['Material Icons', 'Material Icons Outlined', 'Poppins:300,400,500', 'Public Sans:300,400,500,600'],
  },
  custom: {
    families: ['Marvin Visions'],
    urls: ['assets/fonts/MarvinVisions.css'],
  },
});

@NgModule({
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    UiSkeletonModule,
    EnvironmentModule.forRoot({ ...environment, metadata }),
    AuthModule.forRoot(),
  ],
  declarations: [AppComponent],
  providers: [provideHttpClient(withXhr(), withInterceptorsFromDi())],
  bootstrap: [AppComponent],
})
export class AppModule {}
