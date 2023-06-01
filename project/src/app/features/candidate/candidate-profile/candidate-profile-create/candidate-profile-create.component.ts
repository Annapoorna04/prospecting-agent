import { Component, EventEmitter, Output } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ICandidateProfileFormGroup } from '../../models/candidate.model';
import { CandidateService } from '../../services/candidate.service';
import { ICountry, IMasterData } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { combineLatest, map, switchMap, take } from 'rxjs';
import { UserService } from 'src/app/shared/services/user.service';
import { setCurrentCandidateAction } from 'src/app/core/store/candidate/candidate.actions';
import { select, Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { CompanyService } from 'src/app/features/company/services/company.service';
import { updateUserData } from 'src/app/core/store/core.actions';

@Component({
  selector: 'hb-candidate-profile-create',
  templateUrl: './candidate-profile-create.component.html',
  styleUrls: ['./candidate-profile-create.component.scss']
})
export class CandidateProfileCreateComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();
  candidateProfileForm!: FormGroup<ICandidateProfileFormGroup>;
  masterData!: IMasterData;
  isdCodes: ICountry[] = [];

  progressLevel = false;
  detailID:number = 0;
  userProfileID = null;
  currentUserDetails = null;

  userProfilePhoto!: any;
  userResume!: any;

  constructor(private candidateService: CandidateService, private toastService: MessageService, private store: Store,
    private router: Router, private loadingService: LoadingSpinnerService, private companyService: CompanyService) { }

  ngOnInit() {
    this.candidateService.createCandidateProfileForm().subscribe(response => {
      console.log('Create form response:', response);
      this.masterData = response.masterData;
      this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      this.candidateProfileForm = response.candidateProfileFormGroup;
      this.detailID = this.candidateProfileForm.value.basicDetails?.detailID ?? 0;
    })
  }

  onSave() {
    debugger;
    console.log('Candidate Profile Form:', this.candidateProfileForm.value);
    this.userProfilePhoto = this.candidateProfileForm.controls.basicDetails.controls.profilePhoto.value;
    this.userResume = this.candidateProfileForm.controls.basicDetails.controls.resume.value;
    if (this.candidateProfileForm.controls.basicDetails.valid) {
      this.updateUserData();
      this.loadingService.showLoading();
      if (this.detailID === null || this.detailID === 0) {
        this.candidateService.createProfile(this.candidateProfileForm.value).subscribe({
          next: response => {
            this.actionAfterSave(response);
          },
          error: error => {
            this.toastService.add({
              severity: 'error',
              summary: error.statusText,
              detail: error.error.Message
            });
            this.loadingService.hideLoading();
          }
        });
      } else {
        this.candidateService.updateProfile(this.candidateProfileForm.value).subscribe({
          next: response => {
            this.actionAfterSave(response);
          },
          error: error => {
            this.toastService.add({
              severity: 'error',
              summary: error.statusText,
              detail: error.error.Message
            });
            this.loadingService.hideLoading();
          }
        })

      }
    }
    /**
     * TODO
     * Implement Create Candidate Profile API Response
     */
    // this.selectStep.emit(2);
  }

  actionAfterSave(response: any) {
    console.log('Candidate Profile Create Response:', response);
    if (response.userProfileID > 0) {
      this.detailID = response.detailID;
      this.userProfileID = response.userProfileID;
      this.currentUserDetails = response;

      this.store.dispatch(setCurrentCandidateAction({ candidate: { ...response, lastName: response.lastname } }));
      this.progressLevel = true;
      this.createOptionalForms();
      this.toastService.add({
        summary: 'Create Profile',
        severity: 'success',
        detail: 'Profile - Details added successfully..'
      });
      this.router.navigate(['candidate/dashboard']);
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Candidate Basic Details Error',
        detail: response.message
      });
      this.loadingService.hideLoading();
    }
  }

  updateUserData() {
    this.store.pipe(select(selectLoggedInUser), take(1)).pipe(switchMap(data => {
      const user = {
        ...data,
        firstName: this.candidateProfileForm.controls.basicDetails.controls.firstName.value,
        lastname: this.candidateProfileForm.controls.basicDetails.controls.lastName.value,
        mobile: this.candidateProfileForm.controls.basicDetails.controls.mobile.value,
        phone: this.candidateProfileForm.controls.basicDetails.controls.phone.value,
      } as ICurrentUser;
      return this.companyService.updateCompanyUser(user).pipe(map(response => {
        if (response.statusCode === 200) {
          this.store.dispatch(updateUserData({ updateduser: user }));
        } 
      }))
    })).subscribe();
  }

  uploadDoc(profilePhoto: any, resume: any) {
    combineLatest([
      this.candidateService.uploadProfilePhoto(this.detailID ?? 0, profilePhoto),
      this.candidateService.uploadResume(this.detailID ?? 0, resume)
    ]).subscribe((([profilePhotoResponse, resumeResposne]) => {
      /**
       * TODO: Currently Upload profile photo and resume response are coming null
       * Once the api response is fixed will implement response condition
       */
      console.log('Profile Photo upload response:', profilePhotoResponse);
      console.log('Resume upload resposne:', resumeResposne);
      this.userProfilePhoto = null;
      this.userResume = null;
      if (this.currentUserDetails !== null) {
        this.router.navigate(['candidate', 'dashboard']);
      }
    }));
  }

  createOptionalForms() {
  }
}
