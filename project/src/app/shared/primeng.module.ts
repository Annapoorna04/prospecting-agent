import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { StepsModule } from 'primeng/steps';
import {ToastModule} from 'primeng/toast';
import { MessageService } from 'primeng/api';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    InputTextModule,
    ButtonModule,
    StepsModule,
    ToastModule
  ],
  exports: [
    InputTextModule,
    ButtonModule,
    StepsModule,
    ToastModule
  ],
  providers: [MessageService]
})
export class PrimeNgModule { }
