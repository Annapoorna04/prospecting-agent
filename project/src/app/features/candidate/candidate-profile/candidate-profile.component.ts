import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Candidate, CandidateData } from '../candidate';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';

@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileComponent implements OnInit {
  candidate!: Candidate;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  testArray: string[] = [];
  skills = ['html', 'css', 'java', 'angular'];
  constructor(private route: ActivatedRoute) {

  }

  ngOnInit(): void {
    // this.route.data.subscribe(data => {
    //   this.candidate = data['candidate'];
    //   console.log(this.candidate);
    // });
    this.candidate=CandidateData.candidate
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
    if (this.candidate) {
      this.basicDetailsForm.patchValue(this.candidate);
    }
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
