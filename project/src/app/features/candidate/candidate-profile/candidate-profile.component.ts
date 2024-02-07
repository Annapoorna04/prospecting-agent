import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { CandidatePayload, UserData, UserDetails, UserEducation, UserEmployment, UserJobPreferences, UserLocationPreference, UserSkill, UserWorkPermit } from '../candidate';

@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileComponent implements OnInit {
  skills = ['html', 'css', 'java', 'angular'];
  user!: UserData;
  userDetails!: UserDetails;
  userSkills! :UserSkill[];
  userEmployments!: UserEmployment[];
  currentCompanies!:Array<UserEmployment>;
  userJobPreferences!: UserJobPreferences;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showBasicDetailsModal = false;

  constructor(private route: ActivatedRoute) {
  }

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.candidatePayload = data['candidate'];
      console.log('candidate payload', this.candidatePayload);
      this.user = this.candidatePayload.data.user;
      this.userDetails = this.candidatePayload.data.userDetails;
      this.userSkills = this.candidatePayload.data.userSkills;
      this.userEmployments = this.candidatePayload.data.userEmployments;
      this.currentCompanies = this.userEmployments
      .filter(employment => employment.isWorkingCurrently);
      this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
      this.userEducations = this.candidatePayload.data.userEducations;
      this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
      this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;      
      console.log('currentCompanies', this.currentCompanies);
    });
    this.setupBasicDetailsForm();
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
}
