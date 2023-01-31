import { FormControl, FormGroup } from "@angular/forms";

export interface IcompanyBasicDetailsFormGroup {
    companyName: FormControl<string>;
    country: FormControl<string>;
    email: FormControl<string>;
    firstName: FormControl<string>;
    lastName: FormControl<string>;
  }

  export interface ICompanyDetailsFormGroup {
    logo: FormControl<string>;
    phoneISDCode: FormControl<number>;
    phoneNumber: FormControl<string>;
    mobileISDCode: FormControl<number>;
    mobileNumber: FormControl<string>;
    stateId: FormControl<number>;
    cityId: FormControl<number>;
    industryId: FormControl<number>;
    departmentId: FormControl<number>;
    roleId: FormControl<number>;
    postalCode: FormControl<number>;
    companySizeId: FormControl<number>;
    webSiteUrl: FormControl<string>;
    address: FormControl<string>;
    revenueId: FormControl<number>;
    vat: FormControl<string>;
    colorTheme: FormControl<string>;
  }

  export interface ICompanyProfileFormGroup {
  basicDetails: FormGroup<IcompanyBasicDetailsFormGroup>;
  additionalDetails: FormGroup<ICompanyDetailsFormGroup>;
  }