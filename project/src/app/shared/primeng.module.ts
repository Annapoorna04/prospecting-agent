import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { StepsModule } from 'primeng/steps';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { CheckboxModule } from 'primeng/checkbox';
import { TabViewModule } from 'primeng/tabview';
import { CaptchaModule } from 'primeng/captcha';
import {CarouselModule} from 'primeng/carousel';
import {DropdownModule} from 'primeng/dropdown';
import {InputNumberModule} from 'primeng/inputnumber';
import {RadioButtonModule} from 'primeng/radiobutton';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    InputTextModule,
    ButtonModule,
    StepsModule,
    ToastModule,
    CheckboxModule,
    TabViewModule,
    CaptchaModule,
    CarouselModule,
    DropdownModule,
    InputNumberModule,
    RadioButtonModule
  ],
  exports: [
    InputTextModule,
    ButtonModule,
    StepsModule,
    ToastModule,
    CheckboxModule,
    TabViewModule,
    CaptchaModule,
    CarouselModule,
    DropdownModule,
    InputNumberModule,
    RadioButtonModule
  ],
  providers: [MessageService]
})
export class PrimeNgModule { }
