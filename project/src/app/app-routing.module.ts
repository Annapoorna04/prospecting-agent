import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ComingSoonComponent } from './core/components/coming-soon/coming-soon.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'coming-soon'},
  { path: 'coming-soon', component: ComingSoonComponent},
  // { path: 'home', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule) },
  // { path: 'admin', loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule) },
  { path: '**', redirectTo: 'coming-soon' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
