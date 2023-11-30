import { Routes } from '@angular/router';
import { AuthenticateComponent } from './shared/components/authenticate/authenticate.component';

export const routes: Routes = [
   { path: '', pathMatch: 'full', redirectTo: 'home' },
   { path: 'home', loadChildren: () => import('./feature/home/home.module').then(m => m.HomeModule)},
   {
      path: 'company', loadChildren: () => import('./feature/company/company.module').then(m => m.CompanyModule),
    },
   { path: 'signup/:type', component: AuthenticateComponent,
   // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
   },
   { path: 'login/:type', component: AuthenticateComponent,
   // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
   },
];
