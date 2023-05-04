import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { environment } from 'src/environments/environment';
import { ICandidateBasicDetailsFormGroup } from '../../../models/candidate.model';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
@Component({
  selector: 'hb-candidate-basic-details',
  templateUrl: './candidate-basic-details.component.html',
  styleUrls: ['./candidate-basic-details.component.scss']
})
export class CandidateBasicDetailsComponent {
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }

  profilePictureUrl: string | ArrayBuffer | null | undefined = '';
  uploadedResume: File | null = null;

  @Input("formGroup") basicDetails!: FormGroup<ICandidateBasicDetailsFormGroup>;
  @Input() masterData!: IMasterData;
  @Input() isdCodes!: ICountry[];
  @ViewChild('profilePictureArea') profilePicture!: TemplateRef<unknown>;
  states: IState[] = [];
  cities: ICity[] = [];

  ngOnInit() {
    if ( this.basicDetails.controls.countryID.value !== '' ) {
      this.populateStates();
    }
  }

  populateStates() {
    this.states = this.masterData.states.filter(d => d.countryID === Number(this.basicDetails.controls.countryID.value));
    console.log('S', Number(this.basicDetails.controls.countryID.value));
    console.log('States:', this.states);
  }

  populateCities() {
    this.cities = this.masterData.cities.filter(d => d.stateID === Number(this.basicDetails.controls.stateID.value));
    console.log('S', Number(this.basicDetails.controls.stateID.value));
    console.log('States:', this.cities);
  }

  uploadProfilePicture(event: any) {
    console.log('File Upload:', event.target.files);
    this.basicDetails.patchValue({
      profilePhoto: event.target.files
    });
    this.createProfileDisplayUrl(event.target.files[0]);
    console.log('Profile Photo file', this.basicDetails.controls.profilePhoto.value);

    /**
     * TODO
     * Implement Profile Upload API Response
     */
  }

  uploadResume(event: any) {
    console.log('Resume Upload:', event.target.files);
    this.basicDetails.patchValue({
      resume: event.target.files
    });
    this.uploadedResume = event.target.files[0];
    console.log('Resume file', this.basicDetails.controls.resume.value);
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();

    reader.readAsDataURL(file); // read file as data url

    reader.onload = (event) => { // called once readAsDataURL is completed
      this.profilePictureUrl = event.target?.result;
    }
  }
}
