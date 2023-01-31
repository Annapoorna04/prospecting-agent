import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { ICompanyProfileFormGroup } from '../../models/company.model';
import { CompanyService } from '../../services/company.service';

@Component({
  selector: 'hb-basic-details',
  templateUrl: './basic-details.component.html',
  styleUrls: ['./basic-details.component.scss']
})
export class CompanyBasicDetailsComponent implements OnInit {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  companyProfileForm: FormGroup<ICompanyProfileFormGroup>;
  masterData!: IMasterData;
  isEditMode = false;

  constructor(private companyService: CompanyService) { 
    this.companyProfileForm = this.companyService.createCompanyForm();
  }


  ngOnInit() {  
    this.disableBasicInfo();
    this.masterData = this.companyService.getMasterData();
    this.setValidators();
  }

  loadFormData(): void {
    // this.companyProfileForm.controls.additionalDetails.controls.stateId
  }

  disableBasicInfo(): void {
    const basicDetailsFormGroup = this.companyProfileForm.controls.basicDetails;
    Object.keys(basicDetailsFormGroup.controls).forEach((controlName) => {
        const control = basicDetailsFormGroup.get(controlName) as FormControl;
        control.disable();
        // TODO: To be used in Edit Profile
        // control.setValidators(Validators.required);
      });
    console.log(this.companyProfileForm.controls);
  }

  setValidators(): void {
    const requiredFields = [
      'phoneISDCode',
      'phoneNumber',
      'mobileISDCode',
      'mobileNumber',
      'stateId',
      'cityId',
      'industryId',
      'postalCode',
      'webSiteUrl'
    ];
    const additionalDetailsFormGroup = this.companyProfileForm.controls.additionalDetails;
    requiredFields.forEach(field => {
      additionalDetailsFormGroup.get(field)?.setValidators(Validators.required);
    });
    additionalDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave() {
    this.selectStep.emit(2);
  }

}
