import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICompanyDetailsFormGroup, IcompanyBasicDetailsFormGroup } from '../models/company.model';
import * as masterData from '../../../../data/master-data.json';
import { IMasterData } from 'src/app/shared/models/master-data.model';

@Injectable({
  providedIn: 'root'
})
export class CompanyService {

  constructor() { }

  createCompanyForm(): FormGroup {
    return new FormGroup({
      basicDetails: this.createCompanyBasicDetailsFormGroup(),
      additionalDetails: this.createDetailsFormGroup()
    });
  }

  createCompanyBasicDetailsFormGroup(): FormGroup {
    return new FormGroup<IcompanyBasicDetailsFormGroup>({
      companyName: new FormControl('', {nonNullable: true}),
      country: new FormControl('', {nonNullable: true}),
      email: new FormControl('', {nonNullable: true}),
      firstName: new FormControl('', {nonNullable: true}),
      lastName: new FormControl('', {nonNullable: true}),
    });
  }

  createDetailsFormGroup(): FormGroup {
    return new FormGroup<ICompanyDetailsFormGroup>({
      logo: new FormControl('', {nonNullable: true}),
      phoneISDCode: new FormControl(0, {nonNullable: true}),
      phoneNumber: new FormControl('', {nonNullable: true}),
      mobileISDCode: new FormControl(0, {nonNullable: true}),
      mobileNumber: new FormControl('', {nonNullable: true}),
      stateId: new FormControl(0, {nonNullable: true}),
      cityId: new FormControl(0, {nonNullable: true}),
      industryId: new FormControl(0, {nonNullable: true}),
      departmentId: new FormControl(0, {nonNullable: true}),
      roleId: new FormControl(0, {nonNullable: true}),
      postalCode: new FormControl(0, {nonNullable: true}),
      companySizeId: new FormControl(0, {nonNullable: true}),
      revenueId: new FormControl(0, {nonNullable: true}),
      webSiteUrl: new FormControl('', {nonNullable: true}),
      address: new FormControl('', {nonNullable: true}),
      vat: new FormControl('', {nonNullable: true}),
      colorTheme: new FormControl('', {nonNullable: true}),
    });
  }

  getMasterData() {
    return masterData as IMasterData;
  }
}
