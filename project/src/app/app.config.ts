import { ApplicationConfig, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { coreFeatureKey, coreReducer } from './core/store/core.reducer';
import { errorReducer } from './core/store/errors/error.reducer';
import { metaReducer } from './core/store';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes), 
    provideClientHydration(withHttpTransferCacheOptions({includePostRequests: true})), 
    provideStore({[coreFeatureKey]: coreReducer, error: errorReducer}, { metaReducers: metaReducer }), 
    provideStoreDevtools({
      name: 'Hiperbrains App',
      logOnly: environment.production
    })
  ]
};
