import { NgModule } from '@angular/core';

import { IdVerificationRoutingModule } from './id-verification-routing.module';
import { IdVerificationComponent } from './id-verification-popup.component';
import { SharedModule } from '../../shared/shared.module';
import { MessageService } from 'primeng/api';


@NgModule({
    declarations: [
        IdVerificationComponent,
    ],
    imports: [
        SharedModule,
        IdVerificationRoutingModule
    ],
    providers: [MessageService]
})
export class IdVerificationModule { }