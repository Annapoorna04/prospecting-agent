import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UserIdverificationComponent } from './user-idverification.component';

const routes: Routes = [
  { path: '', component: UserIdverificationComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UserIdverificationRoutingModule { }
