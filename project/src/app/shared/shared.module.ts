import { CUSTOM_ELEMENTS_SCHEMA, NO_ERRORS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { PrimeNgModule } from './primeng.module';
import { EmailFooterComponent } from './components/layout/email-footer/email-footer.component';
import { NavbarComponent } from './components/layout/navbar/navbar.component';
import { SidebarComponent } from './components/layout/sidebar/sidebar.component';
import { InvitationVerificationComponent } from './components/verify-invitation/verify-invitation.component';
import { HeaderNavbarComponent } from './components/layout/header-navbar/header-navbar.component';
import { SignupComponent } from './components/signup/signup.component';
import { LoginComponent } from './components/login/login.component';
import { NumericComponent } from './components/primitives/numeric/numeric.component';
import { SkillsComponent } from './components/primitives/skills/skills.component';
import { FileUploadComponent } from './components/primitives/file-upload/file-upload.component';
import { GridComponent } from './components/primitives/grid/grid.component';
import { AutoCompleteComponent } from './components/primitives/auto-complete/auto-complete.component';
import { CalendarInputComponent } from './components/primitives/calendar-input/calendar-input.component';
import { MultiSelectComponent } from './components/primitives/multi-select/multi-select.component';
import { CheckboxComponent } from './components/primitives/checkbox/checkbox.component';
import { DropdownComponent } from './components/primitives/dropdown/dropdown.component';
import { EmailComponent } from './components/primitives/email/email.component';
import { TextComponent } from './components/primitives/inputswitch/input/input.component';
import { RadiobuttonComponent } from './components/primitives/radiobutton/radiobutton.component';
import { TextareaComponent } from './components/primitives/textarea/textarea.component';
import { TextinputComponent } from './components/primitives/textinput/textinput.component';
import { DynamicPipePipe } from './pipes/dynamic-pipe.pipe';
import { SpinnerComponent } from './components/primitives/spinner/spinner.component';
import { AuthenticateComponent } from './components/authenticate/authenticate.component';
import { UserService } from './services/user.service';
import { CandidateSharedService } from './services/candidate.service';
import { IDtoNameConverterPipe } from './pipes/id-to-name-converter.pipe';
import { OnlyLettersDirective } from './directives/only-letters.directive';
import { FilterNumberDirective } from './directives/filter-number.directive';
import { IntlInputPhoneModule } from 'intl-input-phone';
import { DateInputFormatDirective } from './directives/monthyear.directive';
import { CardFormatDirective } from './directives/card.directive';
import { BlockCopyPasteDirective } from './directives/disablepaste.directive';
import { ValidateCard } from './validators/card.validator';
import { CountryPickerComponent } from './components/country-picker/country-picker.component';
import { NgSelectModule } from '@ng-select/ng-select';
import { NumbersOnlyDirective } from './directives/number-only.directive';
import { PaginatorModule } from 'primeng/paginator';
import { ZipCodeValidatorDirective } from './directives/zipcode-validator.directive';
import { QuillModule } from 'ngx-quill';
import { CustomDatePipe } from './pipes/customdate.pipe';
import { TextColorDirective } from './directives/text-color.directive';
import { DateToTextPipe } from './pipes/dateToText.pipe';
import { NumberRangeDirective } from './directives/renge.directive';
import { SortJobsByDatePipe } from './pipes/sortJobsByDate.pipe';
import { NumberWithCommasPipe } from './pipes/custom-comma.pipe';
import { YearsAndMonthsPipe } from './pipes/year-month.pipe';
import { CalendarViewComponent } from './components/calendar-view/calendar-view.component';
import { WeeklyHoursComponent } from './components/weekly-hours/weekly-hours.component';
import { MbscModule } from '@mobiscroll/angular-ivy';
import { OnlyAlphabetsDirective } from './directives/alphabetOnly.directive';
import { AlphanumericDirective } from './directives/alphaNumeric.directive';
import { IfscValidationDirective } from './directives/alphaNumericDisableSpace.directive';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarNewComponent } from './components/calendar-new/calendar-new.component';
import { PdfJsViewerModule } from 'ng2-pdfjs-viewer';
import { NgxDocViewerModule } from 'ngx-doc-viewer';
import { ViewInterviewComponent } from '../features/company/view-interview/view-interview.component';
import { TooltipComponent } from './components/tooltip/tooltip.component';
import { OtpVerificationComponent } from './components/otp-verification/otp-verification.component';
import { NgOtpInputModule } from 'ng-otp-input';
import { MultiFactorAuthenticationComponent } from '../core/components/multi-factor-authentication/multi-factor-authentication.component';
import { MfAuthenticatorComponent } from '../core/components/mf-authenticator/mf-authenticator.component';
import { QRCodeModule } from 'angularx-qrcode';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { SlotSelectionPopupComponent } from './components/slot-selection-popup/slot-selection-popup.component';
import { TrimDialCodeDirective } from './directives/dialcodetrim.directive';
import { TitlecasePipe } from './pipes/titlecase.pipe';
import { NoConsecutiveDashesDirective } from './directives/no-consecutive-dashes.directive';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { InterviewerFeedbackComponent } from '../features/interviewer/interviewer-feedback/interviewer-feedback.component';
import { CandidateProfileViewComponent } from '../features/company/candidate-profile/candidate-profile.component';
import { InterviewerProfileComponent } from '../features/company/interviewer-profile/interviewer-profile.component';
import { JobSeekerTabComponent } from '../features/company/job-seeker-tab/job-seeker-tab.component';
import { InterviewsComponent } from '../features/company/interviews/interviews.component';
import { MaxNumberDirective } from './directives/max-number.directive';
import { ChatComponent } from './components/chat/chat.component';
import { AuthLeftSectionComponent } from './components/auth-left-section/auth-left-section.component';
import { CustomTooltipComponent } from '../shared/custom-tooltip/custom-tooltip.component';
import { CustomDropdownComponent } from '../shared/custom-dropdown/custom-dropdown.component';
import { FileSizePipe } from './pipes/file-size.pipe';
import { CustomPaginationComponent } from '../shared/components/custom-pagination/custom-pagination.component';
import { ViewAllNotificationsComponent } from './components/view-all-notifications/view-all-notifications.component';
import { ChangePasswordComponent } from '../core/components/change-password/change-password.component';
import { AiHiringAssistantPopupComponent } from './components/ai-hiring-assistant-popup/ai-hiring-assistant-popup.component';
import { UserCertificateComponent } from './components/user-certificate/user-certificate.component';
import { PostJobService } from '../features/company/job-post/post-job.service';
import { MonacoEditorModule } from 'ngx-monaco-editor-v2';
import { CodingTestComponent } from './components/coding-test/coding-test.component';
import { HbSkillDropdownComponent } from './components/hb-skill-dropdown/hb-skill-dropdown.component';
@NgModule({
  declarations: [
    CountryPickerComponent,
    EmailFooterComponent,
    NavbarComponent,
    SidebarComponent,
    InvitationVerificationComponent,
    HeaderNavbarComponent,
    SignupComponent,
    LoginComponent,
    MultiSelectComponent,
    CalendarInputComponent,
    AutoCompleteComponent,
    GridComponent,
    FileUploadComponent,
    SkillsComponent,
    NumericComponent,
    CheckboxComponent,
    DropdownComponent,
    EmailComponent,
    TextComponent,
    RadiobuttonComponent,
    TextareaComponent,
    TextinputComponent,
    DynamicPipePipe,
    SpinnerComponent,
    AuthenticateComponent,
    IDtoNameConverterPipe,
    OnlyLettersDirective,
    FilterNumberDirective,
    CardFormatDirective,
    DateInputFormatDirective,
    BlockCopyPasteDirective,
    NumbersOnlyDirective,
    ZipCodeValidatorDirective,
    CustomDatePipe,
    TextColorDirective,
    DateToTextPipe,
    NumberRangeDirective,
    SortJobsByDatePipe,
    NumberWithCommasPipe,
    YearsAndMonthsPipe,
    CalendarViewComponent,
    WeeklyHoursComponent,
    OnlyAlphabetsDirective,
    AlphanumericDirective,
    IfscValidationDirective,
    CalendarNewComponent,
    ViewInterviewComponent,
    TooltipComponent,
    OtpVerificationComponent,
    MultiFactorAuthenticationComponent,
    MfAuthenticatorComponent,
    SlotSelectionPopupComponent,
    TrimDialCodeDirective,
    TitlecasePipe,
    NoConsecutiveDashesDirective,
    InterviewerFeedbackComponent,
    CandidateProfileViewComponent,
    InterviewerProfileComponent,
    JobSeekerTabComponent,
    InterviewsComponent,
    MaxNumberDirective,
    ChatComponent,
    AuthLeftSectionComponent,
    CustomTooltipComponent,
    CustomDropdownComponent,
    FileSizePipe,
    CustomPaginationComponent,
    ViewAllNotificationsComponent,
    ChangePasswordComponent,
    AiHiringAssistantPopupComponent,
    UserCertificateComponent,
    CodingTestComponent,
    HbSkillDropdownComponent
  ],
  imports: [
    FullCalendarModule,
    NgSelectModule,
    FormsModule,
    CommonModule,
    RouterModule,
    PrimeNgModule,
    //  HttpClientModule,
    ReactiveFormsModule,
    IntlInputPhoneModule,
    QRCodeModule,
    PaginatorModule,
    QuillModule.forRoot(),
    MbscModule,
    PdfJsViewerModule,
    NgxDocViewerModule,
    NgOtpInputModule,
    AutoCompleteModule,
    NgxMaskDirective,
    MonacoEditorModule.forRoot()
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA], 
  exports: [
    TrimDialCodeDirective,
    CalendarNewComponent,
    IfscValidationDirective,
    AlphanumericDirective,
    OnlyAlphabetsDirective,
    YearsAndMonthsPipe,
    NumberWithCommasPipe,
    PaginatorModule,
    NgSelectModule,
    NumbersOnlyDirective,
    CountryPickerComponent,
    FormsModule,
    CommonModule,
    RouterModule,
    QRCodeModule,
    PrimeNgModule,
    NumberRangeDirective,
    //  HttpClientModule,
    ReactiveFormsModule,
    CandidateProfileViewComponent,
    EmailFooterComponent,
    NavbarComponent,
    SidebarComponent,
    InvitationVerificationComponent,
    HeaderNavbarComponent,
    SignupComponent,
    LoginComponent,
    MultiSelectComponent,
    CalendarInputComponent,
    AutoCompleteComponent,
    GridComponent,
    FileUploadComponent,
    SkillsComponent,
    NumericComponent,
    CheckboxComponent,
    DropdownComponent,
    EmailComponent,
    RadiobuttonComponent,
    TextareaComponent,
    TextinputComponent,
    DynamicPipePipe,
    SpinnerComponent,
    AuthenticateComponent,
    IDtoNameConverterPipe,
    OnlyLettersDirective,
    FilterNumberDirective,
    IntlInputPhoneModule,
    CardFormatDirective,
    DateInputFormatDirective,
    BlockCopyPasteDirective,
    ZipCodeValidatorDirective,
    QuillModule,
    CustomDatePipe,
    TextColorDirective,
    DateToTextPipe,
    SortJobsByDatePipe,
    CalendarViewComponent,
    WeeklyHoursComponent,
    MbscModule,
    PdfJsViewerModule,
    NgxDocViewerModule,
    ViewInterviewComponent,
    TooltipComponent,
    OtpVerificationComponent,
    NgOtpInputModule,
    MultiFactorAuthenticationComponent,
    MfAuthenticatorComponent,
    AutoCompleteModule,
    SlotSelectionPopupComponent,
    TitlecasePipe,
    NoConsecutiveDashesDirective,
    NgxMaskDirective,
    InterviewerFeedbackComponent,
    InterviewerProfileComponent,
    JobSeekerTabComponent,
    InterviewsComponent,
    MaxNumberDirective,
    ChatComponent,
    AuthLeftSectionComponent,
    CustomTooltipComponent,
    CustomDropdownComponent,
    FileSizePipe,
    CustomPaginationComponent,
    ViewAllNotificationsComponent,
    ChangePasswordComponent,
    AiHiringAssistantPopupComponent,
    UserCertificateComponent,
    CodingTestComponent,
    MonacoEditorModule,
    HbSkillDropdownComponent
  ],
  providers: [DatePipe, CurrencyPipe, UserService, IDtoNameConverterPipe, PostJobService, provideNgxMask()]
})
export class SharedModule { }
