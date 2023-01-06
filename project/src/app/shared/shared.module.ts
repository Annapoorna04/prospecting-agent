import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { PrimeNgModule } from './primeng.module';
import { MainLayoutComponent } from './components/layout/main-layout/main-layout.component';
import { EmailHeaderComponent } from './components/layout/email-header/email-header.component';
import { EmailFooterComponent } from './components/layout/email-footer/email-footer.component';

@NgModule({
  declarations: [
    MainLayoutComponent,
    EmailHeaderComponent,
    EmailFooterComponent
  ],
  imports: [
    CommonModule,
    RouterModule,
    PrimeNgModule,
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    MainLayoutComponent,
    EmailHeaderComponent,
    EmailFooterComponent,
    CommonModule,
    RouterModule,
    PrimeNgModule,
    FormsModule,
    ReactiveFormsModule
  ]
})
export class SharedModule { }
