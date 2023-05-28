import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { environment } from 'src/environments/environment';
import { ICandidateBasicDetailsFormGroup } from '../../../models/candidate.model';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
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
  constructor(
             private toastService: MessageService
            ) { }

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
    let files = event.target.files;
    if (!this.validateFile(files[0].name)) {
      console.log('Selected file format is not supported');
      this.toastService.add({
        severity: 'error',
        summary: 'Upload File',
        detail: 'Please Upload Photo Only PNG And JPG',
        life: 3000
      });
  }else{
    this.basicDetails.patchValue({
      profilePhoto: event.target.files
    });
    this.createProfileDisplayUrl(event.target.files[0]);
    console.log('Profile Photo file', this.basicDetails.controls.profilePhoto.value);
  }
    /**
     * TODO
     * Implement Profile Upload API Response
     */
  }
  validateFile(name: String) {
    var ext = name.substring(name.lastIndexOf('.') + 1);
    if (ext.toLowerCase() == 'png' || ext.toLowerCase() == 'jpg') {
        return true;
    }
    else {
        return false;
    }
}

  uploadResume(event: any) {

    // console.log('Resume Upload:', event.target.files);
    // this.basicDetails.patchValue({
    //   resume: event.target.files
    // });
    // this.uploadedResume = event.target.files[0];
    // console.log('Resume file', this.basicDetails.controls.resume.value);
    console.log("file type: "+event.target.files[0].type);
    if ((event.target.files[0].type === 'application/pdf') || (event.target.files[0].type === 'application/doc') || (event.target.files[0].type === 'application/docx') || (event.target.files[0].type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')) {
      console.log("file type: "+event.target.files[0].type);
      this.basicDetails.patchValue({resume: event.target.files});
      this.uploadedResume = event.target.files[0];
    }else{
      this.toastService.add({
        severity: 'error',
        summary: 'Upload File',
        detail: 'Please Upload File Only Pdf And Doc',
        life: 3000
      });
    }
    // console.log('Resume Upload:', event.target.files);
    // console.log('Resume file', this.basicDetails.controls.resume.value);
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();

    reader.readAsDataURL(file); // read file as data url

    reader.onload = (event) => { // called once readAsDataURL is completed
      this.profilePictureUrl = event.target?.result;
    }
  }
}
