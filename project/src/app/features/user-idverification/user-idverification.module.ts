import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

// PrimeNG Modules
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { FileUploadModule } from 'primeng/fileupload';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

// Shared Modules
import { SharedModule } from '../../shared/shared.module';

// Component
import { UserIdverificationComponent } from './user-idverification.component';
import { UserIdverificationRoutingModule } from './user-idverification-routing.module';

@NgModule({
  declarations: [
    UserIdverificationComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    DropdownModule,
    InputTextModule,
    FileUploadModule,
    ButtonModule,
    DialogModule,
    ToastModule,
    SharedModule,
    UserIdverificationRoutingModule
  ],
  providers: [
    MessageService
  ]
})
export class UserIdverificationModule { }
