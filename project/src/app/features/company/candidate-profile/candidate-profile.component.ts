import { Component, HostListener, Input, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserDetails, UserSkill, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonService } from '../../../shared/services/common.service';


@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileViewComponent implements OnInit {
  activeTabIndex = 0; 
  @Input() candidateID!: any;
  @Input() fromInnerTab = false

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
  userImageUrl: any;
  userType: string = '';
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
    isExpiringSoon: false,
    daysUntilExpiration: ''
  };

  constructor(private toastService: MessageService, private candidateService: CandidateService,
    private route: ActivatedRoute, private spinnerService: LoadingSpinnerService, private sanitizer: DomSanitizer, private commonService: CommonService) {
  }

  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();

    // Calculate the difference in days
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    // Check if it's expiring within a week
    const isExpiringSoon = daysUntilExpiration <= 7;

    return {
        isExpiringSoon,
        daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    const storedData = JSON.parse(localStorage.getItem('loginData')|| '{}')
    this.userType = storedData.userType[0]|| [];


    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })
    
    if(this.fromInnerTab){
      this.receivedUserId = this.candidateID 
    }

    this.candidateService.getCandidateDataById(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;
        this.isExpiring = this.checkExpiringSoon(candidatePayload?.data?.interviewerIDVerification?.idExpirationDate)
        if(candidatePayload.data.user.profilePhoto){
          this.commonService.getFiles(candidatePayload.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
              };
              this.validImage = true;
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url); 
              };
            },
            error: (err) => {
              this.validImage = false;
              console.error('Error loading image', err);
            }
          });
        } else {
          this.validImage = false;
        } 

        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume
        this.userSkills = this.candidatePayload.data.userSkills;
        this.updateExperience();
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
      }
      return null;
    }
  }
  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
  }

  shouldBasicDetailsDisable(): boolean {
    return false
  }

  onSaveBasicDetails(): void {

  }

  pdfUrl!: any
  pdf: any
  viewResume() {
    if (!this.pdfUrl) return;
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        this.pdf = url;
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
    this.showPdfDialog = true;
  }

  downloadDocument() {
    if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = this.pdf;
    link.download = this.getFileNameFromUrl(this.pdf);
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

  updateExperience() {
    this.userSkills.forEach(skill => {
        const months = skill.yearsOfExperience; 
        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;
        
        let result = '';
        if (years > 0) {
          result += `${years} yr${years !== 1 ? 's' : ''}`;
        }
        if (remainingMonths > 0) {
          result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
        }
        skill.formatedYearsOfExperience = result || '0 yrs 0 months'; // Return a default if both are zero
    });
  }

}
