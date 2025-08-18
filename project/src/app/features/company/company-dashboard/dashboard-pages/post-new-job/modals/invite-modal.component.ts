import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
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
export class InviteModalComponent implements OnInit, OnChanges {
  @Input() type: InviteType = 'company';
  @Output() done = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  titleMap: Record<InviteType, string> = {
    company: 'Invite company member',
    jobseeker: 'Invite jobseeker',
    freelancer: 'Invite freelance interviewer'
  };

  form = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    roleId: new FormControl<number | null>(null), // used only for company
  });

  get title(): string { return this.titleMap[this.type]; }
  countries: any[] = [];
  roles: Array<{ companyRoleID: number; companyRoleName: string }>=[];
  loginData: any;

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
    this.configureValidators();
    this.loadRolesIfNeeded();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['type']) {
      this.configureValidators();
      this.loadRolesIfNeeded();
    }
  }

  private configureValidators(): void {
    if (this.type === 'company') {
      this.form.controls.roleId.addValidators([Validators.required]);
    } else {
      this.form.controls.roleId.clearValidators();
      this.form.controls.roleId.setValue(null);
    }
    this.form.controls.roleId.updateValueAndValidity({ emitEvent: false });
  }

  private loadRolesIfNeeded(): void {
    if (this.type !== 'company') return;
    const companyId = this.loginData?.companyID;
    if (companyId) {
      this.companyService.getallrolesandprivilege(companyId).subscribe({
        next: (res: any) => {
          this.roles = (res?.data || []).filter((r: any) => r.companyRoleName !== 'COMPANY ADMIN');
        },
        error: () => { this.roles = []; }
      });
    }
  }

  onCancel(): void { this.cancel.emit(); }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    if (this.type === 'company') {
      this.inviteCompanyMember();
    } else if (this.type === 'jobseeker') {
      this.inviteJobseeker();
    } else {
      this.inviteFreelancer();
    }
  }

  private inviteCompanyMember(): void {
    const { firstName, lastName, email, roleId } = this.form.value;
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
        if (res?.statusCode === 200 || res?.success) {
          this.toast.add({ severity: 'success', summary: 'Invite sent', detail: res?.message || 'Invitation sent.' });
          this.done.emit();
        } else {
          this.toast.add({ severity: 'error', summary: 'Invite failed', detail: res?.message || 'Unable to send invite.'});
        }
      },
      error: () => {
        this.loading.hideLoading();
        this.toast.add({ severity: 'error', summary: 'Invite failed', detail: this.userService.getErrorMassage() });
      }
    });
  }

  private inviteJobseeker(): void {
    const { firstName, lastName, email } = this.form.value;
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
        if (res?.success) {
          this.toast.add({ severity: 'success', summary: 'Invite sent', detail: res.message });
          this.done.emit();
        } else {
          this.toast.add({ severity: 'error', summary: 'Invite failed', detail: res?.message || 'Unable to send invite.'});
        }
      },
      error: () => {
        this.loading.hideLoading();
        this.toast.add({ severity: 'error', summary: 'Invite failed', detail: this.userService.getErrorMassage() });
      }
    });
  }

  private inviteFreelancer(): void {
    const { firstName, lastName, email } = this.form.value;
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
        if (res?.success) {
          this.toast.add({ severity: 'success', summary: 'Invite sent', detail: res.message });
          this.done.emit();
        } else {
          this.toast.add({ severity: 'error', summary: 'Invite failed', detail: res?.message || 'Unable to send invite.'});
        }
      },
      error: () => {
        this.loading.hideLoading();
        this.toast.add({ severity: 'error', summary: 'Invite failed', detail: this.userService.getErrorMassage() });
      }
    });
  }
}


