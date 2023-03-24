import { Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { IJobPostFormGroup } from './models/job-post.model';

@Injectable({
  providedIn: 'root'
})
export class JobPostService {

  constructor() { }

  createJobPostFormGroup(): FormGroup<IJobPostFormGroup> {
    return new FormGroup<IJobPostFormGroup>({
      jobTitle: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      jobType: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      compensation: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      interviewRound: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      payScalePeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      joiningPeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      jobDescription: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      workPlace: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      pointOfContact: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      
      countries: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      states: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      cities: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),

      requiredSkills: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      requiredExperience: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      desiredSkills: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      desiredExperience: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      qualifications: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      specialization: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      jobBenefits: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      aboutCompany: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

    });
  }
}