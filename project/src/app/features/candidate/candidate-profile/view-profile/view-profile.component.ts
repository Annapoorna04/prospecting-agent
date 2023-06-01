import { Component,Input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { Observable, combineLatest, map } from 'rxjs';
import { ICandidate } from 'src/app/core/interfaces/candidate';
import { selectCurrentCandidate, selectCurrentCandidateInfo } from 'src/app/core/store/candidate/candidate.selectors';
import { environment } from 'src/environments/environment';
import { ICandidateBasicDetailsFormGroup } from '../../models/candidate.model';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { CandidateService } from '../../services/candidate.service';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { MessageService } from 'primeng/api';
import { setCurrentCandidateAction } from 'src/app/core/store/candidate/candidate.actions';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';
import { CommonService } from 'src/app/shared/services/common.service';
@Component({
  selector: 'hb-view-profile',
  templateUrl: './view-profile.component.html',
  styleUrls: ['./view-profile.component.scss']
})
export class ViewProfileComponent {
  @Input("formGroup") basicDetails!: FormGroup<ICandidateBasicDetailsFormGroup>;
  values2: string[] | undefined;
  constructor(private store: Store, private candidateService: CandidateService, 
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService, private commonService: CommonService) {}
    filteredLanguage: any[]=[];
    languages: any[]=[];

  workpermit: any[] = [
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
  ];
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
  updateProfileModal = false;
  hasLanguageError: boolean = false;

  candidateInfo$: Observable<any> = this.store.pipe(select(selectCurrentCandidateInfo));
  candidateProfile$: Observable<ICandidate | null> = this.store.pipe(select(selectCurrentCandidate));
  currentUser: ICurrentUser | null = null;
  candidate: ICandidate | null = null;
  masterData: IMasterData | null = null;
  isdCodes: ICountry[] = [];
  states: IState[] | undefined = [];
  cities: ICity[] | undefined = [];

  profileFormGroup!: FormGroup<ICandidateBasicDetailsFormGroup>;
  companyImageUrl =`${environment.candidateLogoSrc }`; 

  maritalStatusList = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' }
  ];

  genderList = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' }
  ];

  ngOnInit() {
    this.candidateService.updateCandidateProfileForm().subscribe(response => {
      console.log('UpdateProfile Page', response);
      this.currentUser = response.currentUser;
      this.masterData = response.masterData;
      this.candidate = response.candidate;
      this.profileFormGroup = response.candidateProfileFormGroup;
      this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      this.companyImageUrl = environment.candidateLogoSrc + this.profileFormGroup.controls.profilePhoto.value;
      if ( this.profileFormGroup.controls.countryID.value !== '' ) {
        this.populateStates();
      }
      if ( this.profileFormGroup.controls.stateID.value !== '' ) {
        this.populateCities();
      }
    });
    this.loadingService.hideLoading();

    this.commonService.getMasterData().subscribe(masterData => {
      this.languages = masterData['languages'];
    });

    this.values2 = this.candidate?.language.split(',') ?? [];

  }

  toggleProfileModal() {
    this.updateProfileModal = !this.updateProfileModal;
  }

  populateStates() {
    this.states = this.masterData?.states.filter(d => d.countryID === Number(this.profileFormGroup.controls.countryID.value));
    console.log('S', Number(this.profileFormGroup.controls.countryID.value));
    console.log('States:', this.states);
  }

  populateCities() {
    this.cities = this.masterData?.cities.filter(d => d.stateID === Number(this.profileFormGroup.controls.stateID.value));
    console.log('S', Number(this.profileFormGroup.controls.stateID.value));
    console.log('States:', this.cities);
  }

  validateLanguage(event: any) {
    this.hasLanguageError = event.target.value === '';
  }

  filterCountry(event:any) {
    let filtered: any[] = [];
    let query = event.query;

    for (let i = 0; i < this.languages.length; i++) {
        let language = this.languages[i];
        if (language.toLowerCase().indexOf(query.toLowerCase()) == 0) {
            filtered.push(language);
        }
    }

    this.filteredLanguage = filtered;
    console.log(this.values2,);
    this.basicDetails.patchValue({
          language: this.values2?.toString()
        });
}

  dateSeleted(event: any) {
    console.log('Date selected:', event);
    console.log('Date:', this.profileFormGroup.get('dateOfBirth')?.value);
    this.profileFormGroup.patchValue({
      dateOfBirth: event.toISOString()
    });
  }

  updateProfile() {
    console.log('Submit Candidate Profile Form', this.profileFormGroup.value);
    this.loadingService.showLoading();
    this.candidateService.updateCandidateProfile(this.profileFormGroup.value).subscribe({
      next: response => {
        console.log('Candidate Profile Update Response:', response);
        if ( response.userProfileID > 0 ) {
          this.toastService.add({
            severity: 'success',
            summary: 'Change Password',
            detail: 'Candidate Profile Updated Successfully.',
            life: 3000
          });
          this.loadingService.hideLoading();
          this.store.dispatch(setCurrentCandidateAction({ candidate: { ...response, lastName: response.lastname } }));
          this.profileFormGroup.reset();
          this.toggleProfileModal();
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Change Password',
            detail: 'Something went wrong, please try again.',
            life: 3000
          });
          this.loadingService.hideLoading();
        }
      },
      error: error => {
        console.log('Error on Update Candidate Profile:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Change Password',
          detail: 'Something went wrong, please try again.',
          life: 3000
        });
        this.loadingService.hideLoading();
      }
    });
  }
}
