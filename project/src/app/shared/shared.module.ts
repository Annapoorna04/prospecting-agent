import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
// import { MaterialModule } from './material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { PrimengModule } from './primeng.module';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    RouterModule,
    // MaterialModule,
    PrimengModule,
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    CommonModule,
    RouterModule,
    // MaterialModule,
    PrimengModule,
    FormsModule,
    ReactiveFormsModule
  ]
})
export class SharedModule { }
