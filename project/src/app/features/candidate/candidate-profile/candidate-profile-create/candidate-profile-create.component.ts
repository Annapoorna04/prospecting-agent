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

  constructor(private candidateService: CandidateService, private toastService: MessageService, private store: Store) {}

  ngOnInit() {
    // this.candidateProfileForm = this.candidateService.createCandidateProfileForm();
    this.candidateService.createCandidateProfileForm().subscribe(response => {
      console.log('Create form response:', response);
      this.masterData = response.masterData;
      this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      this.candidateProfileForm = response.candidateProfileFormGroup;
    })
  }

  onSave() {
    console.log('Candidate Profile Form:', this.candidateProfileForm.value);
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
            // console.log('Progress Level:', this.progressLevel);
            this.uploadDoc();
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Candidate Basic Details Error',
              detail: response.message
            });
          }
        },
        error: error => {
          this.toastService.add({
            severity: 'error',
            summary: error.statusText,
            detail: error.error.Message
          });
        }
      });
    }
    /**
     * TODO
     * Implement Create Candidate Profile API Response
     */
    // this.selectStep.emit(2);
  }

  uploadDoc() {
    let profilePhotoData = new FormData();
    profilePhotoData.append('file', this.candidateProfileForm.controls.basicDetails.controls.profilePhoto.value);
    let resumeData = new FormData();
    resumeData.append('file', this.candidateProfileForm.controls.basicDetails.controls.resume.value);
    // this.candidateService.uploadProfilePhoto(this.detailID ?? 0, profilePhotoData).subscribe(response => {
    //   console.log('ProfilePhoto Response:', response);
    // });
    /**
     * TODO
     * Once both file upload api services will be working
     * then we can use combineLatest
     */
    // combineLatest([
    //   this.candidateService.uploadProfilePhoto(this.detailID ?? 0, profilePhotoData),
    //   this.candidateService.uploadResume(this.detailID ?? 0, resumeData)
    // ]).subscribe((([profilePhoto, resume]) => {
    //   console.log('Profile Photo upload response:', profilePhoto);
    //   console.log('Resume upload resposne:', resume);
    // }));
  }
}
