import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { environment } from 'src/environments/environment';
import { ICandidateBasicDetailsFormGroup } from '../../../models/candidate.model';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { CandidateService } from '../../../services/candidate.service';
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
  resumeName = '';

  @Input("formGroup") basicDetails!: FormGroup<ICandidateBasicDetailsFormGroup>;
  @Input() masterData!: IMasterData;
  @Input() isdCodes!: ICountry[];
  @ViewChild('profilePictureArea') profilePicture!: TemplateRef<unknown>;
  states: IState[] = [];
  cities: ICity[] = [];
  constructor(
             private toastService: MessageService,
             private candidateService:CandidateService
            ) { }

  ngOnInit() {
    this.profilePictureUrl = `${environment.candidateLogoSrc}${this.basicDetails.controls.profilePhoto.value}`;
    this.resumeName = this.basicDetails.controls.resume.value;
    if ( this.basicDetails.controls.countryID.value !== '' ) {
      this.populateStates();
    }
  }

  populateStates() {
    this.states = this.masterData.states.filter(d => d.countryID === Number(this.basicDetails.controls.countryID.value));
    console.log('S', Number(this.basicDetails.controls.countryID.value));
    console.log('States:', this.states);
    this.populateCities();
  }

  populateCities() {
    this.cities = this.masterData.cities.filter(d => d.stateID === Number(this.basicDetails.controls.stateID.value));
    console.log('S', Number(this.basicDetails.controls.stateID.value));
    console.log('States:', this.cities);
  }

  uploadProfilePicture(event: any) {
    console.log('File Upload:', event.target.files);
    let files = event.target.files;
    const file = files[0];
    const fileSize = file.size / 1024 / 1024; // Size in MB
  
    if (!this.validateFile(file.name)) {
      console.log('Selected file format is not supported');
      this.toastService.add({
        severity: 'error',
        summary: 'Upload File',
        detail: 'Please Upload Photo Only PNG And JPG',
        life: 3000
      });
    } else if (fileSize > 2) {
      console.log('File size exceeds the limit');
      this.toastService.add({
        severity: 'error',
        summary: 'Upload File',
        detail: 'Please upload a file up to 2MB in size.',
        life: 3000
      });
    } else {
      this.basicDetails.patchValue({
        profilePhoto: event.target.files
      });
      this.createProfileDisplayUrl(file);
      console.log('Profile Photo file', this.basicDetails.controls.profilePhoto.value);
      this.candidateService.uploadProfilePhoto(this.basicDetails.value.detailID ?? 0,  this.basicDetails.controls.profilePhoto.value)
      .subscribe(data=>{
        this.basicDetails.controls.profilePhoto.setValue(data.src);
        this.profilePictureUrl = `${environment.candidateLogoSrc}${this.basicDetails.controls.profilePhoto.value}`;
        this.toastService.add({
          severity: 'success',
          summary: 'Upload File',
          detail: 'Profile photo uploaded successfully.'
        });
        console.log(data);
      });
      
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
  if (event.target.files && event.target.files.length > 0) {
    const file = event.target.files[0];
    const fileSize = file.size / 1024 / 1024; // Size in MB

    if (
      (file.type === 'application/msword' || file.type === 'application/pdf' || file.type === 'application/doc' || file.type === 'application/docx' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') &&
      fileSize <= 2
    ) {
      this.basicDetails.patchValue({ resume: file });
      this.uploadedResume = file;
      this.resumeName = file.name;
      this.candidateService.uploadResume(this.basicDetails.value.detailID ?? 0, [file]).subscribe(data=>{
        this.basicDetails.controls.resume.setValue(data.result);
        console.log(data);
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Upload',
          detail: 'Resume uploaded successfully.'
        });
      });
      
    } else {
      this.basicDetails.controls.resume.setErrors({
        fileFormat: true, // Set error for file format
        maxSize: fileSize > 2, // Set error for file size exceeding 2MB
      });
      this.toastService.add({
        severity: 'error',
        summary: 'Resume Upload',
        detail: 'Please upload a PDF or DOC file within 2MB.',
      });
    }
  }
    // console.log('Resume Upload:', event.target.files);
    // console.log('Resume file', this.basicDetails.controls.resume.value);
  }
  
  removeResume(): void {
    this.uploadedResume = null;
    this.resumeName = '';
    this.basicDetails.controls.resume.setValue('');
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();

    reader.readAsDataURL(file); // read file as data url

    reader.onload = (event) => { // called once readAsDataURL is completed
      this.profilePictureUrl = event.target?.result;
    }

  }
}
