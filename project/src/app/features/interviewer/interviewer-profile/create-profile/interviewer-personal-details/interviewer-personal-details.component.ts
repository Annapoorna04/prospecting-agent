import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { IInterviewerBasicDetailsFormGroup } from '../../../models/interviewer.model';

@Component({
  selector: 'hb-interviewer-personal-details',
  templateUrl: './interviewer-personal-details.component.html',
  styleUrls: ['./interviewer-personal-details.component.scss']
})
export class InterviewerPersonalDetailsComponent {
  @Input("formGroup") basicDetails!: FormGroup<IInterviewerBasicDetailsFormGroup>;
  values2: string[] | undefined;
  gender!: string;
  date1: Date | undefined;
  hasLanguageError: boolean = false;
  hasDateError: boolean = false;

  maritalStatusList = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' },
    { name: 'Divorced', value: 'divorced' },
    { name: 'Widow', value: 'widow' }
  ];

  genderList = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Other', value: 'other' }
  ];

  validateDateOfBirth(event: any) {
    console.log('Date of Birth blured:', event);
    this.hasDateError = event.target.value === '';
  }

  dateSeleted(event: any) {
    console.log('Date selected:', event);
    this.basicDetails.patchValue({
      dateOfBirth: event.toISOString()
    });
  }

  genderSelected(event: any) {
    this.basicDetails.patchValue({
      gender: this.gender
    });
  }

  addLanguage(event: any) {
    console.log('Add language:', this.values2);
    this.basicDetails.patchValue({
      language: this.values2?.toString()
    });
    this.hasLanguageError = false;
  }

  validateLanguage(event: any) {
    this.hasLanguageError = event.target.value === '';
  }

  removeLanguage(event: any) {
    console.log('Remove language:', this.values2);
    this.basicDetails.patchValue({
      language: this.values2?.toString()
    });
  }
}
