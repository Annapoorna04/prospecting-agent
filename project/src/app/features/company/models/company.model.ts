import { FormControl, FormGroup } from "@angular/forms";

export interface IcompanyBasicDetailsFormGroup {
  companyName: FormControl<string>;
  country: FormControl<string>;
  countryId: FormControl<number>;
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
  postalCode: FormControl<string>;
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

export interface IEditCompanyAdditionalDetailsFormGroup extends IcompanyBasicDetailsFormGroup {
  logo: FormControl<string>;
  mobileISDCode: FormControl<number>;
  mobileNumber: FormControl<string>;
  webSiteUrl: FormControl<string>;
  stateId: FormControl<number>;
  cityId: FormControl<number>;
} 

export interface IEditCompanyBasicDetailsFormGroup {
  phoneISDCode: FormControl<number>;
  phoneNumber: FormControl<string>;
  industryId: FormControl<number>;
  departmentId: FormControl<number>;
  roleId: FormControl<number>;
  stateId: FormControl<number>;
  cityId: FormControl<number>;
  postalCode: FormControl<string>;
  companySizeId: FormControl<number>;
  address: FormControl<string>;
  revenueId: FormControl<number>;
  vat: FormControl<string>;
  themeColour: FormControl<string>;
  mobileISDCode: FormControl<number>;
  mobileNumber: FormControl<string>;
}

export interface IEditCompanyFormGroup {
  additionalDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup>;
  basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup>;
}

export interface ICompanyProfileRequestPayload {
  companyID: number;
  companyName: string;
  countryID: number;
  BusinessEmail: string;
  firstName: string;
  lastName: string;
  companyLogo: string;
  phoneNumber: string;
  mobileNumber: string;
  stateID: number;
  cityID: number;
  industryID: number;
  departmentID: number;
  roleID: number;
  zipCode: string;
  companySizeID: number;
  companyWebsiteUrl: string;
  companyAddress: string;
  companyRevenueID: number;
  vat: string;
  themeColour: string;
  isActive: boolean;
  isDeleted: boolean;
}

export interface ICompanyUser {
  id?: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  designation?: string;
  department?: string;
  roleName: string;
  status?: string;
  isActive: boolean;
  isApproved: boolean;
  access?: Array<string>;
}


export function getDefaultCompanyProfileRequest(): ICompanyProfileRequestPayload {
  return {
    companyID: 0,
    companyName: '',
    countryID: 0,
    BusinessEmail: '',
    firstName: '',
    lastName: '',
    companyLogo: '',
    phoneNumber: '',
    mobileNumber: '',
    stateID: 0,
    cityID: 0,
    industryID: 0,
    departmentID: 0,
    roleID: 0,
    zipCode: '',
    companySizeID: 0,
    companyWebsiteUrl: '',
    companyAddress: '',
    companyRevenueID: 0,
    vat: '',
    themeColour: '',
    isActive: true,
    isDeleted: false
  } as ICompanyProfileRequestPayload;
}

export function overWriteCompanyProfileRequest(overrides: Partial<ICompanyProfileRequestPayload>): ICompanyProfileRequestPayload {
  let request = getDefaultCompanyProfileRequest();

  return Object.assign(request, overrides);
}