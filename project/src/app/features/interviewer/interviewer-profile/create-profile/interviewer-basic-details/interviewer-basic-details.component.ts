import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
import { InterviewerService } from '../../../services/interviewer.service';
import { FormGroup } from '@angular/forms';
import { IInterviewerBasicDetailsFormGroup } from '../../../models/interviewer.model';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { setCurrentCandidateAction } from 'src/app/core/store/candidate/candidate.actions';
import { Store } from '@ngrx/store';
import { setCurrentInterviewerAction } from 'src/app/core/store/interviewer/interviewer.actions';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-interviewer-basic-details',
  templateUrl: './interviewer-basic-details.component.html',
  styleUrls: ['./interviewer-basic-details.component.scss']
})
export class InterviewerBasicDetailsComponent {

  constructor(private interviewerService: InterviewerService, private toastService: MessageService, private store: Store, private router: Router) {}
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
  basicDetailsForm!: FormGroup<IInterviewerBasicDetailsFormGroup>;
  masterData!: IMasterData;
  isdCodes: ICountry[] = [];
  states: IState[] = [];
  cities: ICity[] = [];

  profilePictureUrl: string | ArrayBuffer | null | undefined = '';
  uploadedResume: File | null = null;

  userProfilePhoto!: any;
  userResume!: any;

  progressLevel = false;
  detailID = null;
  userProfileID = null;
  currentUserDetails = null;

  ngOnInit() {
    this.interviewerService.createInterviewerProfileForm().subscribe(response => {
      console.log('Interviewer create form response:', response);
      this.basicDetailsForm = response.interviewerBasicDetailsFormGroup;
      this.masterData = response.masterData;
      this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      if ( this.basicDetailsForm.controls.countryID.value > 0 ) {
        this.populateStates();
      }

      if ( this.basicDetailsForm.controls.stateID.value > 0 ) {
        this.populateCities();
      }
    });
  }

  populateStates() {
    this.states = this.masterData.states.filter(d => d.countryID === Number(this.basicDetailsForm.controls.countryID.value));
    console.log('S', Number(this.basicDetailsForm.controls.countryID.value));
    console.log('States:', this.states);
  }

  populateCities() {
    this.cities = this.masterData.cities.filter(d => d.stateID === Number(this.basicDetailsForm.controls.stateID.value));
    console.log('S', Number(this.basicDetailsForm.controls.stateID.value));
    console.log('States:', this.cities);
  }

  uploadProfilePicture(event: any) {
    console.log('File Upload:', event.target.files);
    this.basicDetailsForm.patchValue({
      profilePhoto: event.target.files
    });
    this.createProfileDisplayUrl(event.target.files[0]);
    console.log('Profile Photo file', this.basicDetailsForm.controls.profilePhoto.value);

    /**
     * TODO
     * Implement Profile Upload API Response
     */
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();

    reader.readAsDataURL(file); // read file as data url

    reader.onload = (event) => { // called once readAsDataURL is completed
      this.profilePictureUrl = event.target?.result;
    }
  }

  uploadResume(event: any) {
    console.log('Resume Upload:', event.target.files);
    this.basicDetailsForm.patchValue({
      resume: event.target.files
    });
    this.uploadedResume = event.target.files[0];
    console.log('Resume file', this.basicDetailsForm.controls.resume.value);
  }

  onSave() {
    console.log('Candidate Profile Form:', this.basicDetailsForm.value);
    this.userProfilePhoto = this.basicDetailsForm.controls.profilePhoto.value;
    this.userResume = this.basicDetailsForm.controls.resume.value;
    if ( this.basicDetailsForm.valid ) {
      this.interviewerService.createProfile(this.basicDetailsForm.value).subscribe({
        next: response => {
          console.log('Candidate Profile Create Response:', response);
          if ( response.userProfileID > 0 ) {
            this.detailID = response.detailID;
            this.userProfileID = response.userProfileID;
            this.currentUserDetails = response;
            this.store.dispatch(setCurrentInterviewerAction({interviewer: response}));
            this.progressLevel = true;
            // this.uploadDoc(this.userProfilePhoto, this.userResume);
            this.router.navigateByUrl('/interviewer/dashboard');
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
  }
}
