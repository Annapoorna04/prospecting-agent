import { NgModule } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { PrimeNgModule } from './primeng.module';
import { MainLayoutComponent } from './components/layout/main-layout/main-layout.component';
import { EmailHeaderComponent } from './components/layout/email-header/email-header.component';
import { EmailFooterComponent } from './components/layout/email-footer/email-footer.component';
import { TextComponent } from './components/primitives/input/input.component';
import { LoginComponent } from './components/login/login.component';
import { SignupComponent } from './components/signup/signup.component';
import { AuthenticateComponent } from './components/authenticate/authenticate.component';
import { EmailComponent } from './components/primitives/email/email.component';
import { TestComponent } from './components/test/test.component';
import { UserService } from './services/user.service';
import { PageNotFoundComponent } from './components/page-not-found/page-not-found.component';
import { TextinputComponent } from './components/primitives/textinput/textinput.component';
import { RadiobuttonComponent } from './components/primitives/radiobutton/radiobutton.component';
import { CheckboxComponent } from './components/primitives/checkbox/checkbox.component';
import { TextareaComponent } from './components/primitives/textarea/textarea.component';
import { DropdownComponent } from './components/primitives/dropdown/dropdown.component';
import { HeaderNavbarComponent } from './components/layout/header-navbar/header-navbar.component';
import { SidebarComponent } from './components/layout/sidebar/sidebar.component';
import { MultiSelectComponent } from './components/primitives/multi-select/multi-select.component';
import { CalendarInputComponent } from './components/primitives/calendar-input/calendar-input.component';
import { DocumentVerificationComponent } from './components/verify-document/verify-document.component';
import { IdentityVerificationComponent } from './components/verify-identity/verify-identity.component';
import { ReferenceVerificationComponent } from './components/verify-reference/verify-reference.component';
import { ProfileVerifiedComponent } from './components/profile-verified/profile-verified.component';
import { CountriesComponent } from './components/countries/countries.component';
import { IDtoNameConverterPipe } from './pipes/id-to-name-converter.pipe';
import { AutoCompleteComponent } from './components/primitives/auto-complete/auto-complete.component';
import { TestGridComponent } from './components/test-grid/test-grid.component';
import { GridComponent } from './components/primitives/grid/grid.component';
import { DynamicPipePipe } from './pipes/dynamic-pipe.pipe';
import { FileUploadComponent } from './components/primitives/file-upload/file-upload.component';
import { SkillsComponent } from './components/primitives/skills/skills.component';
import { NumericComponent } from './components/primitives/numeric/numeric.component';
import { InvitationVerificationComponent } from './components/verify-invitation/verify-invitation.component';
import { SpinnerComponent } from './components/primitives/spinner/spinner.component';

@NgModule({
  declarations: [
    MainLayoutComponent,
    EmailHeaderComponent,
    EmailFooterComponent,
    TextComponent,
    LoginComponent,
    SignupComponent,
    AuthenticateComponent,
    EmailComponent,
    TestComponent,
    PageNotFoundComponent,
    TextinputComponent,
    RadiobuttonComponent,
    CheckboxComponent,
    TextareaComponent,
    DropdownComponent,
    HeaderNavbarComponent,
    SidebarComponent,
    MultiSelectComponent,
    CalendarInputComponent,
    DocumentVerificationComponent,
    IdentityVerificationComponent,
    ReferenceVerificationComponent,
    ProfileVerifiedComponent,
    CountriesComponent,
    IDtoNameConverterPipe,
    AutoCompleteComponent,
    TestGridComponent,
    GridComponent,
    DynamicPipePipe,
    FileUploadComponent,
    SkillsComponent,
    NumericComponent,
    InvitationVerificationComponent,
    SpinnerComponent
  ],
  imports: [
    CommonModule,
    HttpClientModule,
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
    HttpClientModule,
    RouterModule,
    PrimeNgModule,
    FormsModule,
    ReactiveFormsModule,
    TextComponent,
    LoginComponent,
    SignupComponent,
    AuthenticateComponent,
    EmailComponent,
    TextinputComponent,
    RadiobuttonComponent,
    CheckboxComponent,
    TextareaComponent,
    DropdownComponent,
    HeaderNavbarComponent,
    SidebarComponent,
    MultiSelectComponent,
    CalendarInputComponent,
    DocumentVerificationComponent,
    IdentityVerificationComponent,
    ReferenceVerificationComponent,
    ProfileVerifiedComponent,
    IDtoNameConverterPipe,
    AutoCompleteComponent,
    GridComponent,
    DynamicPipePipe,
    FileUploadComponent,
    SkillsComponent,
    NumericComponent,
    SpinnerComponent
  ],
  providers: [UserService, DatePipe, CurrencyPipe, IDtoNameConverterPipe]
})
export class SharedModule { }
