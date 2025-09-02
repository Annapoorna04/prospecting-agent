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

export type InviteType = 'company' | 'jobseeker' | 'freelancer';

@Component({
  selector: 'hb-invite-modal',
  templateUrl: './invite-modal.component.html',
  styleUrls: ['./invite-modal.component.scss']
})
export class InviteModalComponent implements OnInit, OnChanges, OnDestroy {
  @Input() type: InviteType = 'company';
  @Output() done = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  titleMap: Record<InviteType, string> = {
    company: 'Invite company member',
    jobseeker: 'Invite jobseeker',
    freelancer: 'Invite freelance interviewer'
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
    roleId: new FormControl<number | null>(null), // used only for company
  });

  get title(): string { return this.titleMap[this.type]; }
  countries: any[] = [];
  roles: Array<{ companyRoleID: number; companyRoleName: string }> = [];
  loginData: any;
  isSubmitting = false;
  mailFormat: string = ''; // Company email domain
  private emailValueSubscription: any; // To unsubscribe from previous subscription

  // Validation error messages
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
    private loading: LoadingSpinnerService
  ) {}

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    this.store.select(selectCountries).subscribe(c => this.countries = c || []);
    
    // Set up company email domain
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

  // Setup real-time email validation
  private setupEmailValidation(): void {
    // Clear any existing subscription
    if (this.emailValueSubscription) {
      this.emailValueSubscription.unsubscribe();
    }
    
    // Set up new subscription for email validation
    this.emailValueSubscription = this.form.controls.email.valueChanges.subscribe(value => {
      if (value) {
        // Mark as touched to show errors while typing
        this.form.controls.email.markAsTouched();
        // Trigger validation
        this.form.controls.email.updateValueAndValidity({ emitEvent: false });
      }
    });
  }

  // Company email validator
  private companyEmailValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const email: string = control.value;
      
      // First check if it's a valid email format
      const isValidEmail = Validators.email(control);
      if (isValidEmail) {
        return isValidEmail;
      }
      
      // Then check if it matches company domain
      if (!email || !this.mailFormat) {
        return { 'validity': true };
      }
      
      const validity = email.toLowerCase().endsWith(`@${this.mailFormat.toLowerCase()}`);
      console.log('Email validation:', { email, mailFormat: this.mailFormat, validity });
      
      return validity ? null : { 'validity': true };
    };
  }

  private configureValidators(): void {
    // Clear existing validators first
    this.form.controls.roleId.clearValidators();
    this.form.controls.email.clearValidators();
    
    if (this.type === 'company') {
      // Company type: requires role and company email domain validation
      this.form.controls.roleId.addValidators([Validators.required]);
      this.form.controls.email.addValidators([
        Validators.required, 
        Validators.email, 
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
        this.companyEmailValidator()
      ]);
    } else {
      // Jobseeker and Freelancer: only basic email validation
      this.form.controls.roleId.setValue(null);
      this.form.controls.email.addValidators([
        Validators.required, 
        Validators.email, 
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
      ]);
    }
    
    // Update validity
    this.form.controls.roleId.updateValueAndValidity({ emitEvent: false });
    this.form.controls.email.updateValueAndValidity({ emitEvent: false });
    
    // Re-setup email validation for the new type
    this.setupEmailValidation();
  }

  private loadRolesIfNeeded(): void {
    if (this.type !== 'company') return;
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
          const fieldMessages = this.validationMessages[key];
          if (fieldMessages && typeof errorKey === 'string') {
            const message = fieldMessages[errorKey];
            if (message) {
              errors.push(message);
            }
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
      // For email, show errors while typing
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
        // For other fields, show errors only when touched
        if (control.touched) {
          const errors = control.errors;
          const firstError = Object.keys(errors)[0];
          const fieldMessages = this.validationMessages[fieldName];
          if (fieldMessages && typeof firstError === 'string') {
            return fieldMessages[firstError] || '';
          }
        }
      }
    }
    return '';
  }

  // Get email validation message based on type
  getEmailValidationMessage(): string {
    if (this.type === 'company') {
      return 'Please enter a valid company email address';
    } else {
      return 'Please enter a valid email address';
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.form.get(fieldName);
    if (fieldName === 'email') {
      // For email, show errors while typing
      return !!(control && control.invalid && control.value);
    }
    // For other fields, show errors only when touched
    return !!(control && control.invalid && control.touched);
  }

  private inviteCompanyMember(): void {
    const { firstName, lastName, email, roleId } = this.form.value;
    
    if (!this.validateRequiredFields(firstName, lastName, email, roleId)) {
      this.isSubmitting = false;
      return;
    }

    const payload: any = {
      email,
      firstName,
      lastName,
      companyRoleIDs: roleId ? [roleId] : [],
      userType: 'COMPANY_USER',
      countryID: this.loginData?.countryID,
      companyName: this.loginData?.companyName,
      companyID: this.loginData?.companyID,
      invitationFrom: this.loginData?.userID,
      IsPrivilegeModified: false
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
      mobile: null,
      phoneISDCode: null,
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
        mobile: null,
        phoneISDCode: null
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
      isPrivilegeModified: false,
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

  // Method to reset form
  resetForm(): void {
    this.form.reset();
    this.form.markAsUntouched();
    this.isSubmitting = false;
  }

  // Method to check if form is valid for submission
  canSubmit(): boolean {
    return this.form.valid && !this.isSubmitting;
  }

  // Block invalid characters for first name
  onFirstNameInput(event: any): void {
    const input = event.target;
    const value = input.value;
    // Remove any non-alphabetic characters
    const cleanValue = value.replace(/[^a-zA-Z]/g, '');
    if (value !== cleanValue) {
      input.value = cleanValue;
      this.form.controls.firstName.setValue(cleanValue);
    }
  }

  // Block invalid characters for last name
  onLastNameInput(event: any): void {
    const input = event.target;
    const value = input.value;
    // Remove any non-alphabetic characters
    const cleanValue = value.replace(/[^a-zA-Z]/g, '');
    if (value !== cleanValue) {
      input.value = cleanValue;
      this.form.controls.lastName.setValue(cleanValue);
    }
  }

  // Block invalid characters on keypress for first name
  onFirstNameKeyPress(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.charCode);
    if (!/[a-zA-Z]/.test(char)) {
      event.preventDefault();
    }
  }

  // Block invalid characters on keypress for last name
  onLastNameKeyPress(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.charCode);
    if (!/[a-zA-Z]/.test(char)) {
      event.preventDefault();
    }
  }

  // Email input handler for real-time validation
  onEmailInput(event: any): void {
    const value = event.target.value;
    console.log('Email input:', { value, type: this.type, mailFormat: this.mailFormat });
    
    if (value) {
      // Mark as touched and trigger validation
      this.form.controls.email.markAsTouched();
      this.form.controls.email.updateValueAndValidity({ emitEvent: false });
      
      // Force validation check for all types
      if (this.type === 'company') {
        // For company type, check company domain validation
        const email = value.toLowerCase();
        const isValidCompanyEmail = email.endsWith(`@${this.mailFormat.toLowerCase()}`);
        console.log('Company email validation:', { email, mailFormat: this.mailFormat, isValidCompanyEmail });
        if (!isValidCompanyEmail) {
          this.form.controls.email.setErrors({ ...this.form.controls.email.errors, validity: true });
        }
      }
      
      console.log('Email errors:', this.form.controls.email.errors);
    }
  }
}


