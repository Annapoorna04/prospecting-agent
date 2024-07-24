import { Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserDetails, UserSkill, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';


@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileViewComponent implements OnInit {
  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  user!: UserData;
  userDetails!: UserDetails;
  userSkills!: UserSkill[];
  userEmployments!: UserEmployment[];
  currentCompanies!: Array<UserEmployment>;
  userJobPreferences!: UserJobPreferences;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  receivedUserId: any;
  safePdfUrl!: SafeResourceUrl;
  showPdfDialog: boolean = false;
  constructor(private toastService: MessageService, private candidateService: CandidateService,
    private route: ActivatedRoute,
    private spinnerService: LoadingSpinnerService, private sanitizer: DomSanitizer) {
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();

    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })

    this.candidateService.getCandidateDataById(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;
        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume ? environment.companyProfileImg + candidatePayload.data?.user?.containerName + '/' + candidatePayload.data?.user?.resume : null
        //console.log(this.pdfUrl);
        
        this.userSkills = this.candidatePayload.data.userSkills;
        this.userEmployments = this.candidatePayload.data.userEmployments;
        this.currentCompanies = this.userEmployments.filter(employment => employment.isWorkingCurrently);
        this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        this.userEducations = this.candidatePayload.data.userEducations;
        this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userQualifications = this.candidatePayload.data.userQualifications;
        this.spinnerService.hideLoading();
      },
      error: (error: any) => {
        console.error('An error occurred:', error);
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.candidatePayload?.message,
          life: 2500
        });
      }
    });

    this.setupBasicDetailsForm();
  }
  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }
  private setupBasicDetailsForm(): void {
    this.basicDetailsForm = new FormGroup({
      userID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      phone: new FormControl('', [Validators.required, Validators.minLength(4)]),
      userProfileID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      detailID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      gender: new FormControl('', [Validators.required, Validators.minLength(4)]),
      maritalStatus: new FormControl('', [Validators.required, Validators.minLength(4)]),
      dateOfBirth: new FormControl('', [Validators.required, Validators.minLength(4)]),
      language: new FormControl('', [Validators.required, Validators.minLength(4)]),
      address: new FormControl('', [Validators.required, Validators.minLength(4)]),
      stateID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      cityID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      postalCode: new FormControl('', [Validators.required, Validators.minLength(4)]),
      professionalSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
      executiveSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
    }, { validators: this.customValidator('stateID', 'cityID') });
  }
  customValidator(x: string, y: string): ValidatorFn {
    return (controls: AbstractControl) => {
      if (controls) {
        const controlValue1 = controls.get('phone')!.value;
        const controlValue2 = controls.get('dateOfBirth')!.value;

        // if (controlValue1 !== controlValue2) {
        //   //this is an error set for a specific control which you can use in a mat-error
        //   controls.get('ConfirmPassword')?.setErrors({ not_the_same: true });
        //   //this is the returned error for the form normally used to disable a submit button
        //   return { mismatchedPassword: true }
        // }
      }
      return null;
    }
  }
  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
    this.setBasicDetailsObtained();
  }

  editSkillsModal() {

  }

  setBasicDetailsObtained() {
    // if (this.candidate) {
    //   this.basicDetailsForm.patchValue(this.candidate);
    // }
  }

  shouldBasicDetailsDisable(): boolean {
    return false
  }

  onSaveBasicDetails(): void {

  }

  pdfUrl!: any
  viewResume() {
    if (!this.pdfUrl) return;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.pdfUrl);
    this.showPdfDialog = true;

    // window.open(this.pdfUrl, '_blank');
  }

  downloadDocument() {
    if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = this.pdfUrl;
    link.download = this.getFileNameFromUrl(this.pdfUrl);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    }
  }

  getFileNameFromUrl(url: string): string {
    return url.split('/').pop() || 'downloaded-document';
  }

  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }

  back(){
    window.history.back()
  }

  contentLoaded() {
    console.log('File loaded');
  }
}
