import { ApplicationConfig, APP_INITIALIZER, importProvidersFrom } from '@angular/core';
import { DefaultUrlSerializer, InMemoryScrollingFeature, InMemoryScrollingOptions, UrlSerializer, UrlTree, provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { BrowserModule, provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { coreFeatureKey, coreReducer } from './core/store/core.reducer';
import { errorReducer } from './core/store/errors/error.reducer';
import { metaReducer } from './core/store';
import { environment } from '../environments/environment';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideToastr } from 'ngx-toastr';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getMessaging, provideMessaging } from '@angular/fire/messaging';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { demoInterceptor } from './core/helpers/auth.interceptor';
import { MessageService } from 'primeng/api';
import { domainUrlInterceptor } from './core/helpers/domain-url.interceptor';
import { apiRequestCountInterceptor } from './core/helpers/api-request-count.interceptor';
import { provideEnvironmentNgxMask } from 'ngx-mask'
import { MsalModule, MSAL_INSTANCE } from '@azure/msal-angular';
import { InteractionType, IPublicClientApplication, PublicClientApplication } from '@azure/msal-browser';

export default class CustomUrlSerializer implements UrlSerializer {
  private _defaultUrlSerializer: DefaultUrlSerializer = new DefaultUrlSerializer();

  parse(url: string): UrlTree {
    // Encode "+" to "%2B"
    url = url.replace(/\+/gi, '%2B');
    // Use the default serializer.
    return this._defaultUrlSerializer.parse(url);
  }

  serialize(tree: UrlTree): string {
    return this._defaultUrlSerializer.serialize(tree).replace(/\+/gi, '%2B');
  }
}

const scrollConfig: InMemoryScrollingOptions = {
  scrollPositionRestoration: 'top',
  anchorScrolling: 'enabled',
};

const inMemoryScrollingFeature: InMemoryScrollingFeature =
  withInMemoryScrolling(scrollConfig);

export function msalInstanceFactory(): IPublicClientApplication {
  const authConfig = environment.microsoftAuth ?? {};
  const redirectUri =
    authConfig.redirectUri ?? (typeof window !== 'undefined' ? window.location.origin : '/');

  return new PublicClientApplication({
    auth: {
      clientId: authConfig.clientId ?? '',
      authority: authConfig.authority ?? 'https://login.microsoftonline.com/common',
      redirectUri,
      navigateToLoginRequestUrl: false
    },
    cache: {
      cacheLocation: 'localStorage',
      storeAuthStateInCookie: false
    }
  });
}

export function initializeMsal(instance: IPublicClientApplication) {
  return () => instance.initialize();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideToastr(),
    provideEnvironmentNgxMask(),
    provideRouter(routes, inMemoryScrollingFeature),
    provideClientHydration(withHttpTransferCacheOptions({ includePostRequests: true })),
    provideHttpClient(withInterceptors([apiRequestCountInterceptor, demoInterceptor, domainUrlInterceptor])),
    provideStore({ [coreFeatureKey]: coreReducer, error: errorReducer }, { metaReducers: metaReducer }),
    provideStoreDevtools({
      name: 'Hiperbrains App',
      logOnly: environment.production
    }),
    MessageService,
    importProvidersFrom(
      BrowserAnimationsModule,
      BrowserModule,
      HttpClientModule,
      MsalModule.forRoot(
        msalInstanceFactory(),
        {
          interactionType: InteractionType.Popup,
          authRequest: {
            scopes: environment.microsoftAuth?.scopes ?? ['User.Read', 'Calendars.ReadWrite']
          }
        },
        {
          interactionType: InteractionType.Popup,
          protectedResourceMap: new Map()
        }
      )
    ),
    { provide: UrlSerializer, useClass: CustomUrlSerializer },
    provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
    provideMessaging(() => getMessaging()),
    provideFirestore(() => getFirestore()),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeMsal,
      deps: [MSAL_INSTANCE],
      multi: true
    }
  ]
};
