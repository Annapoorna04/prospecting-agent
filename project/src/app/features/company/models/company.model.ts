import { FormControl, FormGroup } from "@angular/forms";
import { ILocation } from "src/app/shared/models/shared.models";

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


export interface ICompanyProfile {
  companyID: number;
  companyName: string;
  companyLogo: string;
  industryID: number;
  roleID: number;
  departmentID: number;
  companySizeID: number;
  companyWebsiteUrl: string;
  companyAddress: string;
  companyRevenueID: number;
  vat: string;
  themeColour: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  modifiedBy: string;
  createdDate: Date;
  modifiedDate: Date;
}

export interface ICompanyProfileCreateRequest {
  UserID: number;
  companyProfile: ICompanyProfile;
  locations: ILocation[];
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

