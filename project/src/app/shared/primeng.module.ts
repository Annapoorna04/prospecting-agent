import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { StepsModule } from 'primeng/steps';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CheckboxModule } from 'primeng/checkbox';
import { TabViewModule } from 'primeng/tabview';
// import { CaptchaModule } from 'primeng/captcha';
import { CarouselModule } from 'primeng/carousel';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { TableModule } from 'primeng/table';
import { SplitButtonModule } from 'primeng/splitbutton';
import { RadioButtonModule } from 'primeng/radiobutton';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { MultiSelectModule } from 'primeng/multiselect';
import { CalendarModule } from 'primeng/calendar';
import {DialogModule} from 'primeng/dialog';
import {BadgeModule} from 'primeng/badge';
import {PasswordModule} from 'primeng/password';
import {ChipsModule} from 'primeng/chips';
import {ProgressBarModule} from 'primeng/progressbar';
import {AutoCompleteModule} from 'primeng/autocomplete';
import {FieldsetModule} from 'primeng/fieldset';
import {OverlayPanelModule} from 'primeng/overlaypanel';
import {SelectButtonModule} from 'primeng/selectbutton';
import {TooltipModule} from 'primeng/tooltip';
import {BreadcrumbModule} from 'primeng/breadcrumb';
import { FileUploadModule } from 'primeng/fileupload';
import { InputSwitchModule } from 'primeng/inputswitch';
import { MenuModule } from 'primeng/menu';
import { PanelModule } from 'primeng/panel';
import { SliderModule } from 'primeng/slider';
import { DividerModule } from 'primeng/divider';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { RatingModule } from 'primeng/rating';
import { TagModule } from 'primeng/tag';
import { AccordionModule } from 'primeng/accordion';
import { FormsModule } from '@angular/forms';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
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
    // CaptchaModule,
    CarouselModule,
    DropdownModule,
    InputNumberModule,
    TableModule,
    SplitButtonModule,
    RadioButtonModule,
    InputTextareaModule,
    MultiSelectModule,
    CalendarModule,
    DialogModule,
    BadgeModule,
    PasswordModule,
    ChipsModule,
    ProgressBarModule,
    AutoCompleteModule,
    FieldsetModule,
    OverlayPanelModule,
    SelectButtonModule,
    TooltipModule,
    BreadcrumbModule,
    FileUploadModule,
    InputSwitchModule ,
    MenuModule,
    PanelModule,
    SliderModule,
    DividerModule,
    ConfirmDialogModule,
    RatingModule,
    TagModule,
    AccordionModule,
    FormsModule,
    ProgressSpinnerModule
  ],
  exports: [
    InputTextModule,
    ButtonModule,
    StepsModule,
    ToastModule,
    CheckboxModule,
    TabViewModule,
    // CaptchaModule,
    CarouselModule,
    DropdownModule,
    InputNumberModule,
    TableModule,
    SplitButtonModule,
    RadioButtonModule,
    InputTextareaModule,
    MultiSelectModule,
    CalendarModule,
    DialogModule,
    BadgeModule,
    PasswordModule,
    ChipsModule,
    ProgressBarModule,
    AutoCompleteModule,
    FieldsetModule,
    OverlayPanelModule,
    SelectButtonModule,
    TooltipModule,
    BreadcrumbModule,
    FileUploadModule,
    InputSwitchModule ,
    MenuModule,
    PanelModule,
    SliderModule,
    DividerModule,
    ConfirmDialogModule,
    RatingModule,
    TagModule,
    AccordionModule,
    FormsModule,
    ProgressSpinnerModule
  ],
  providers: [MessageService, ConfirmationService]
})
export class PrimeNgModule { }
