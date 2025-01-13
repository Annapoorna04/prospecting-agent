import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IdVerificationComponent } from './id-verification-popup.component';

const routes: Routes = [{
    path: '', component: IdVerificationComponent
}];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class IdVerificationRoutingModule { }
