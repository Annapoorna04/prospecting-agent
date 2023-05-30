import { Component, EventEmitter, Output } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ICandidateProfileFormGroup } from '../../models/candidate.model';
import { CandidateService } from '../../services/candidate.service';
import { ICountry, IMasterData } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { combineLatest } from 'rxjs';
import { UserService } from 'src/app/shared/services/user.service';
import { setCurrentCandidateAction } from 'src/app/core/store/candidate/candidate.actions';
import { Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';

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
  detailID = null;
  userProfileID = null;
  currentUserDetails = null;

  userProfilePhoto!: any;
  userResume!: any;

  constructor(private candidateService: CandidateService, private toastService: MessageService, private store: Store,
     private router: Router, private loadingService: LoadingSpinnerService) {}

  ngOnInit() {
    this.candidateService.createCandidateProfileForm().subscribe(response => {
      console.log('Create form response:', response);
      this.masterData = response.masterData;
      this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      this.candidateProfileForm = response.candidateProfileFormGroup;
    })
  }

  onSave() {
    console.log('Candidate Profile Form:', this.candidateProfileForm.value);
    this.userProfilePhoto = this.candidateProfileForm.controls.basicDetails.controls.profilePhoto.value;
    this.userResume = this.candidateProfileForm.controls.basicDetails.controls.resume.value;
    this.loadingService.showLoading();
    if ( this.candidateProfileForm.controls.basicDetails.valid ) {
      this.candidateService.createProfile(this.candidateProfileForm.value).subscribe({
        next: response => {
          console.log('Candidate Profile Create Response:', response);
          if ( response.userProfileID > 0 ) {
            this.detailID = response.detailID;
            this.userProfileID = response.userProfileID;
            this.currentUserDetails = response;
            this.store.dispatch(setCurrentCandidateAction({candidate: response}));
            this.progressLevel = true;
            this.createOptionalForms();
            // console.log('Progress Level:', this.progressLevel);
            this.uploadDoc(this.userProfilePhoto, this.userResume);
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
    }
    /**
     * TODO
     * Implement Create Candidate Profile API Response
     */
    // this.selectStep.emit(2);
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
      if ( this.currentUserDetails !== null ) {
        this.router.navigate(['candidate', 'dashboard']);
      }
    }));
  }

  createOptionalForms() {
    
  }
}
