import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, Validators, AbstractControl, ValidatorFn } from '@angular/forms';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../../../../core/store/core.state';
import { selectCountries } from '../../../../../../core/store/master-data/master-data.selectors';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../../../shared/services/loading-spinner.service';
import { CompanyService } from '../../../../services/company.service';
import { UserService } from '../../../../../../shared/services/user.service';
import { CandidateSharedService } from '../../../../../../shared/services/candidate.service';
import { SuperAdminServiceService } from '../../../../../superadmin/super-admin-service.service';
import { Optional } from '@angular/core';

export type InviteType = 'company' | 'jobseeker' | 'freelancer' | 'superadmin';

@Component({
  selector: 'hb-invite-modal',
  templateUrl: './invite-modal.component.html',
  styleUrls: ['./invite-modal.component.scss']
})
export class InviteModalComponent implements OnInit, OnChanges, OnDestroy {
  @Input() type: InviteType = 'company';
  @Input() selectedFeatureActivities: any[] = [];
  @Output() done = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
  @Output() formDataReady = new EventEmitter<any>();

  titleMap: Record<InviteType, string> = {
    company: 'Invite company member',
    jobseeker: 'Invite jobseeker',
    freelancer: 'Invite freelance interviewer',
    superadmin: 'Invite SuperAdmin user'
  };

  form = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z]+$/)
      ]
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z]+$/)
      ]
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
      ]
    }),
    roleId: new FormControl<number | null>(null),
  });

  get title(): string { return this.titleMap[this.type]; }
  countries: any[] = [];
  roles: Array<{ companyRoleID: number; companyRoleName: string }> = [];
  loginData: any;
  isSubmitting = false;
  mailFormat: string = '';
  private emailValueSubscription: any;

  validationMessages: Record<string, Record<string, string>> = {
    firstName: {
      required: 'First name is required',
      minlength: 'First name must be at least 2 characters long',
      maxlength: 'First name cannot exceed 50 characters',
      pattern: 'First name can only contain letters (no numbers, spaces, or special characters)'
    },
    lastName: {
      required: 'Last name is required',
      minlength: 'Last name must be at least 2 characters long',
      maxlength: 'Last name cannot exceed 50 characters',
      pattern: 'Last name can only contain letters (no numbers, spaces, or special characters)'
    },
    email: {
      required: 'Email is required',
      email: 'Please enter a valid email address',
      pattern: 'Please enter a valid email format',
      validity: 'Mail you entered must be related to this company.'
    },
    roleId: {
      required: 'User role is required'
    }
  };

  constructor(
    private store: Store<IAppState>,
    private userService: UserService,
    private toast: MessageService,
    private companyService: CompanyService,
    private candidateService: CandidateSharedService,
    private loading: LoadingSpinnerService,
    @Optional() private superAdminService?: SuperAdminServiceService
  ) { }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    this.store.select(selectCountries).subscribe(c => this.countries = c || []);
    if (this.loginData?.email) {
      const temp = this.loginData.email.split('@');
      if (temp?.length > 1) {
        this.mailFormat = temp[temp.length - 1];
      }
    }

    this.configureValidators();
    this.loadRolesIfNeeded();
    this.setupEmailValidation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['type']) {
      this.configureValidators();
      this.loadRolesIfNeeded();
      this.setupEmailValidation();
    }
  }

  ngOnDestroy(): void {
    if (this.emailValueSubscription) {
      this.emailValueSubscription.unsubscribe();
    }
  }

  private setupEmailValidation(): void {
    if (this.emailValueSubscription) {
      this.emailValueSubscription.unsubscribe();
    }

    this.emailValueSubscription = this.form.controls.email.valueChanges.subscribe(value => {
      if (value) {
        this.form.controls.email.markAsTouched();
        this.form.controls.email.updateValueAndValidity({ emitEvent: false });
      }
    });
  }

  private companyEmailValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const email: string = control.value;
      const isValidEmail = Validators.email(control);
      if (isValidEmail) {
        return isValidEmail;
      }

      if (!email || !this.mailFormat) {
        return { 'validity': true };
      }

      const validity = email.toLowerCase().endsWith(`@${this.mailFormat.toLowerCase()}`);

      return validity ? null : { 'validity': true };
    };
  }

  private configureValidators(): void {
    this.form.controls.roleId.clearValidators();
    this.form.controls.email.clearValidators();
    this.form.controls.lastName.clearValidators();

    if (this.type === 'company') {
      this.form.controls.roleId.addValidators([Validators.required]);
      this.form.controls.email.addValidators([
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
        this.companyEmailValidator()
      ]);
      this.form.controls.lastName.addValidators([
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z]+$/)
      ]);
    } else if (this.type === 'superadmin') {
      // For superadmin, roleId is not required (we use featureActivities instead)
      this.form.controls.roleId.setValue(null);
      this.form.controls.email.addValidators([
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
      ]);
    } else {
      this.form.controls.roleId.setValue(null);
      this.form.controls.email.addValidators([
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
      ]);
    }

    if (this.type === 'superadmin') {
      this.form.controls.lastName.addValidators([
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z]+$/)
      ]);
    } else if (this.type === 'jobseeker' || this.type === 'freelancer') {
      this.form.controls.lastName.addValidators([
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z]+$/)
      ]);
    }

    this.form.controls.roleId.updateValueAndValidity({ emitEvent: false });
    this.form.controls.email.updateValueAndValidity({ emitEvent: false });
    this.form.controls.lastName.updateValueAndValidity({ emitEvent: false });
    this.setupEmailValidation();
  }

  private loadRolesIfNeeded(): void {
    if (this.type === 'company') {
      const companyId = this.loginData?.companyID;
      if (companyId) {
        this.companyService.getallrolesandprivilege(companyId).subscribe({
          next: (res: any) => {
            this.roles = (res?.data || []).filter((r: any) => r.companyRoleName !== 'COMPANY ADMIN');
          },
          error: () => {
            this.roles = [];
            this.toast.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to load user roles'
            });
          }
        });
      }
    }
    // For superadmin, we don't load roles - we use feature-activities instead
  }

  onCancel(): void {
    this.cancel.emit();
  }

  submit(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.showValidationErrors();
      return;
    }

    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;

    if (this.type === 'company') {
      this.inviteCompanyMember();
    } else if (this.type === 'jobseeker') {
      this.inviteJobseeker();
    } else if (this.type === 'superadmin') {
      // For superadmin, emit form data and let parent handle submission
      this.formDataReady.emit({
        firstName: this.form.value.firstName,
        lastName: this.form.value.lastName,
        email: this.form.value.email
      });
      this.isSubmitting = false;
    } else {
      this.inviteFreelancer();
    }
  }

  private showValidationErrors(): void {
    const errors: string[] = [];

    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
      if (control && control.errors && control.touched) {
        const fieldErrors = control.errors;
        Object.keys(fieldErrors).forEach(errorKey => {
          let message: string | undefined;
          if (key === 'lastName' && errorKey === 'minlength' && (this.type === 'company' || this.type === 'jobseeker' || this.type === 'freelancer')) {
            message = 'Last name must be at least 3 characters long';
          } else {
            const fieldMessages = this.validationMessages[key];
            if (fieldMessages && typeof errorKey === 'string') {
              message = fieldMessages[errorKey];
            }
          }
          if (message) {
            errors.push(message);
          }
        });
      }
    });

    if (errors.length > 0) {
      this.toast.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: errors[0],
        life: 5000
      });
    }
  }

  getFieldError(fieldName: string): string {
    const control = this.form.get(fieldName);
    if (control && control.errors) {
      if (fieldName === 'email') {
        if (control.value) {
          const errors = control.errors;
          const firstError = Object.keys(errors)[0];
          const fieldMessages = this.validationMessages[fieldName];
          if (fieldMessages && typeof firstError === 'string') {
            return fieldMessages[firstError] || '';
          }
        }
      } else {
        if (control.touched) {
          const errors = control.errors;
          const firstError = Object.keys(errors)[0];
          if (fieldName === 'lastName' && firstError === 'minlength' && (this.type === 'company' || this.type === 'jobseeker' || this.type === 'freelancer')) {
            return 'Last name must be at least 3 characters long';
          }
          const fieldMessages = this.validationMessages[fieldName];
          if (fieldMessages && typeof firstError === 'string') {
            return fieldMessages[firstError] || '';
          }
        }
      }
    }
    return '';
  }

  getEmailValidationMessage(): string {
    if (this.type === 'company') {
      return 'Please enter a valid company email address';
    } else if (this.type === 'superadmin') {
      return 'Please enter a valid email address';
    } else {
      return 'Please enter a valid email address';
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.form.get(fieldName);
    if (fieldName === 'email') {
      return !!(control && control.invalid && control.value);
    }
    return !!(control && control.invalid && control.touched);
  }

  private inviteCompanyMember(): void {
    const { firstName, lastName, email, roleId } = this.form.value;

    if (!this.validateRequiredFields(firstName, lastName, email, roleId)) {
      this.isSubmitting = false;
      return;
    }

    let extractedRoleId: number | null = null;
    if (roleId) {
      if (typeof roleId === 'object' && roleId !== null && 'companyRoleID' in roleId) {
        extractedRoleId = (roleId as any).companyRoleID;
      } else if (typeof roleId === 'number') {
        extractedRoleId = roleId;
      } else {
        extractedRoleId = parseInt(roleId as string);
      }
    }

    const payload: any = {
      email,
      firstName,
      lastName,
      companyRoleIDs: extractedRoleId ? [extractedRoleId] : [],
      userType: 'COMPANY_USER',
      countryID: this.loginData?.countryID,
      companyName: this.loginData?.companyName,
      companyID: this.loginData?.companyID,
      invitationFrom: this.loginData?.userID,
      IsPrivilegeModified: extractedRoleId ? false : false
    };

    this.loading.showLoading();
    this.candidateService.inviteUser(payload).subscribe({
      next: (res: any) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        if (res?.statusCode === 200 || res?.success) {
          this.toast.add({
            severity: 'success',
            summary: 'Success',
            detail: res?.message || 'Company member invitation sent successfully.'
          });
          this.done.emit();
        } else {
          this.toast.add({
            severity: 'error',
            summary: 'Invite Failed',
            detail: res?.message || 'Unable to send company member invite.'
          });
        }
      },
      error: (error) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage() || 'Failed to send invitation'
        });
      }
    });
  }

  private inviteJobseeker(): void {
    const { firstName, lastName, email } = this.form.value;

    if (!this.validateRequiredFields(firstName, lastName, email)) {
      this.isSubmitting = false;
      return;
    }

    const payload = {
      companyID: this.loginData?.companyID,
      companyName: this.loginData?.companyName,
      countryID: this.loginData?.countryID,
      mobile: '',
      phoneISDCode: '',
      invitation: {
        invitationTo: email,
        invitationFrom: this.loginData?.userID,
        firstName,
        lastName,
        userType: 'CANDIDATE',
        status: '',
        sentDate: new Date(),
        expiryDate: '',
        createdBy: this.loginData?.email,
        createdDate: new Date(),
        isActive: true,
        countryID: this.loginData?.countryID,
        mobile: '',
        phoneISDCode: ''
      }
    };

    this.loading.showLoading();
    this.companyService.inviteCandidate(payload).subscribe({
      next: (res: any) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        if (res?.success) {
          this.toast.add({
            severity: 'success',
            summary: 'Success',
            detail: res.message || 'Jobseeker invitation sent successfully.'
          });
          this.done.emit();
        } else {
          this.toast.add({
            severity: 'error',
            summary: 'Invite Failed',
            detail: res?.message || 'Unable to send jobseeker invite.'
          });
        }
      },
      error: (error) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage() || 'Failed to send invitation'
        });
      }
    });
  }

  private inviteFreelancer(): void {
    const { firstName, lastName, email } = this.form.value;

    if (!this.validateRequiredFields(firstName, lastName, email)) {
      this.isSubmitting = false;
      return;
    }

    const payload = {
      email,
      firstName,
      lastName,
      companyRoleIDs: [],
      userType: 'FREELANCER',
      countryID: this.loginData?.countryID,
      companyName: this.loginData?.companyName,
      companyID: this.loginData?.companyID,
      invitationFrom: this.loginData?.userID,
      IsPrivilegeModified: false,
      fromBulkUpload: false
    };

    this.loading.showLoading();
    this.companyService.inviteexternalinterviewer(payload).subscribe({
      next: (res: any) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        if (res?.success) {
          this.toast.add({
            severity: 'success',
            summary: 'Success',
            detail: res.message || 'Freelancer invitation sent successfully.'
          });
          this.done.emit();
        } else {
          this.toast.add({
            severity: 'error',
            summary: 'Invite Failed',
            detail: res?.message || 'Unable to send freelancer invite.'
          });
        }
      },
      error: (error) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage() || 'Failed to send invitation'
        });
      }
    });
  }

  private inviteSuperAdmin(): void {
    const { firstName, lastName, email } = this.form.value;

    if (!this.validateRequiredFields(firstName, lastName, email)) {
      this.isSubmitting = false;
      return;
    }

    if (!this.superAdminService) {
      this.toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'SuperAdmin service not available'
      });
      this.isSubmitting = false;
      return;
    }

    // Use selectedFeatureActivities if available, otherwise empty array
    const featureActivities = this.selectedFeatureActivities && this.selectedFeatureActivities.length > 0 
      ? this.selectedFeatureActivities 
      : [];

    if (featureActivities.length === 0) {
      this.toast.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please select at least one feature-activity permission.'
      });
      this.isSubmitting = false;
      return;
    }

    const payload: any = {
      firstName,
      lastName,
      email,
      featureActivities: featureActivities,
      invitedBy: this.loginData.email
    };

    this.loading.showLoading();
    this.superAdminService.invitesuperadminuser(payload).subscribe({
      next: (res: any) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        if (res?.success || res?.statusCode === 200) {
          this.toast.add({
            severity: 'success',
            summary: 'Success',
            detail: res?.message || 'SuperAdmin user invitation sent successfully.'
          });
          this.done.emit();
        } else {
          this.toast.add({
            severity: 'error',
            summary: 'Invite Failed',
            detail: res?.message || 'Unable to send SuperAdmin user invite.'
          });
        }
      },
      error: (error) => {
        this.loading.hideLoading();
        this.isSubmitting = false;
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage() || 'Failed to send invitation'
        });
      }
    });
  }

  private validateRequiredFields(...fields: any[]): boolean {
    for (const field of fields) {
      if (!field || (typeof field === 'string' && field.trim() === '')) {
        this.toast.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields.'
        });
        return false;
      }
    }
    return true;
  }

  resetForm(): void {
    this.form.reset();
    this.form.markAsUntouched();
    this.isSubmitting = false;
  }

  canSubmit(): boolean {
    return this.form.valid && !this.isSubmitting;
  }

  onFirstNameInput(event: any): void {
    const input = event.target;
    const value = input.value;
    const cleanValue = value.replace(/[^a-zA-Z]/g, '');
    if (value !== cleanValue) {
      input.value = cleanValue;
      this.form.controls.firstName.setValue(cleanValue);
    }
  }

  onLastNameInput(event: any): void {
    const input = event.target;
    const value = input.value;
    const cleanValue = value.replace(/[^a-zA-Z]/g, '');
    if (value !== cleanValue) {
      input.value = cleanValue;
      this.form.controls.lastName.setValue(cleanValue);
    }
  }

  onFirstNameKeyPress(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.charCode);
    if (!/[a-zA-Z]/.test(char)) {
      event.preventDefault();
    }
  }

  onLastNameKeyPress(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.charCode);
    if (!/[a-zA-Z]/.test(char)) {
      event.preventDefault();
    }
  }


  onEmailInput(event: any): void {
    const value = event.target.value;
    if (value) {
      this.form.controls.email.markAsTouched();
      this.form.controls.email.updateValueAndValidity({ emitEvent: false });
      if (this.type === 'company' && this.mailFormat) {
        const email = value.toLowerCase();
        const isValidCompanyEmail = email.endsWith(`@${this.mailFormat.toLowerCase()}`);
        if (!isValidCompanyEmail) {
          this.form.controls.email.setErrors({ ...this.form.controls.email.errors, validity: true });
        }
      }
    }
  }
}