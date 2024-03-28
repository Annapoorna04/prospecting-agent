import { Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { CandidatePayload, UserData, UserDetails, UserEducation, UserEmployment, UserJobPreferences, UserLocationPreference, UserQualification, UserSkill, UserWorkPermit } from '../candidate';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { IMasterData } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';

@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileComponent implements OnInit {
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
  loginData:any
  languages: any[] = []
  industry: any[] = []
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []
  filter = true
  visible = false
  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();

  constructor(private toastService: MessageService,
    private userService: UserService, private candidateService: CandidateService,
    private store: Store<IAppState>,
     private spinnerService: LoadingSpinnerService) {
      this.initializeKeySkillFormGroup()
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.loginData = this.userService.getLoginData()

    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[0].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName })
        // this.filteredFormatedCity = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForCareerBreak = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForJobPreferance = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
      })
    });

    this.candidateService.getCandidateData().subscribe({
      next: (candidatePayload: CandidatePayload) => {
        this.candidatePayload = candidatePayload
        console.log('candidate payload', this.candidatePayload);
        this.user = this.candidatePayload.data.user;
        this.userDetails = this.candidatePayload.data.userDetails;
        this.userSkills = this.candidatePayload.data.userSkills;
        this.userEmployments = this.candidatePayload.data.userEmployments;
        this.currentCompanies = this.userEmployments.filter(employment => employment.isWorkingCurrently);
        this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        this.userEducations = this.candidatePayload.data.userEducations;
        this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userQualifications = this.candidatePayload.data.userQualifications;
        console.log('currentCompanies', this.currentCompanies);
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

  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }

  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////
  keySkillsFormGroup: any


  initializeKeySkillFormGroup() {
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([])
      // this.createKeySkillFormArray()
    })
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
  }

  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      yearsOfExperience: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      isPrimary: new FormControl(true),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }

  ///////////////////////////////////////////// Key Skill Form Group functions ends  //////////////////////////////////////////////////////////

  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }

}
