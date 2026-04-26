// noinspection JSDeprecatedSymbols

import {provideZoneChangeDetection} from "@angular/core";
import {platformBrowserDynamic} from '@angular/platform-browser-dynamic';
import {registerLicense} from '@syncfusion/ej2-base';

registerLicense('Ngo9BigBOggjHTQxAR8/V1JHaF5cWWdCf1FpRmJGdld5fUVHYVZUTXxaS00DNHVRdkdlWXtccnVXR2lZUUVxXUBWYEo=')

import {AppModule} from './app/app.module';

platformBrowserDynamic().bootstrapModule(AppModule, {applicationProviders: [provideZoneChangeDetection({eventCoalescing: true})],})
  .catch(err => console.error(err));
