import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { MessageService } from 'primeng/api';
import { DatePipe } from '@angular/common';

// Component moved to CoreModule and routed in app.routes.ts
const routes: Routes = [];

@NgModule({
  declarations: [
    // FreelancerBotInterviewComponent moved to CoreModule
  ],
  imports: [
    RouterModule.forChild(routes),
    SharedModule
  ],
  providers: [DatePipe, MessageService],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class FreelancerInterviewModule { }

