import { NgModule } from '@angular/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { BrowserModule } from '@angular/platform-browser';
import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';


@NgModule({
  declarations: [
    MainLayoutComponent,
    ComingSoonComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    SharedModule,
    RouterModule
  ],
  exports: [MainLayoutComponent, ComingSoonComponent]
})
export class CoreModule { }
