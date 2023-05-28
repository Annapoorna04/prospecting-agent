import { Component, Input } from '@angular/core';
import { ICandidateBasicDetailsFormGroup } from '../../../models/candidate.model';
import { FormGroup } from '@angular/forms';
import { CommonService } from 'src/app/shared/services/common.service';
@Component({
  selector: 'hb-candidate-personal-details',
  templateUrl: './candidate-personal-details.component.html',
  styleUrls: ['./candidate-personal-details.component.scss']
})
export class CandidatePersonalDetailsComponent {
  @Input("formGroup") basicDetails!: FormGroup<ICandidateBasicDetailsFormGroup>;
  values2: string[] | undefined;
  gender!: string;
  date1: Date | undefined;
  hasDateError: boolean = false;
  hasLanguageError: boolean = false;
  filteredLanguage: any[]=[];
  languages: any[]=[];

  maritalStatusList = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' }
  ];

  genderList = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' }
  ];
  constructor(
               private commonService: CommonService,
            ) {}

  ngOnInit(): void {
    // TODO: Move this call to master data effect.
    this.commonService.getMasterData().subscribe(masterData => {
      this.languages = masterData['languages'];
    });
  }

  filterCountry(event:any) {
    debugger;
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

  validateDateOfBirth(event: any) {
    console.log('Date of Birth blured:', event);
    this.hasDateError = event.target.value === '';
  }

  dateSeleted(event: any) {
    console.log('Date selected:', event);
    this.basicDetails.patchValue({
      dateOfBirth: event.toISOString()
    });
    this.hasDateError = false;
  }

  genderSelected(event: any) {
    this.basicDetails.patchValue({
      gender: this.gender
    });
  }

  // addLanguage(event: any) {
  //   console.log('Add language:', this.values2);
  //   this.basicDetails.patchValue({
  //     language: this.values2?.toString()
  //   });
  //   this.hasLanguageError = false;
  // }

  validateLanguage(event: any) {
    this.hasLanguageError = event.target.value === '';
  }

  // removeLanguage(event: any) {
  //   console.log('Remove language:', this.values2);
  //   this.basicDetails.patchValue({
  //     language: this.values2?.toString()
  //   });
  // }
}
