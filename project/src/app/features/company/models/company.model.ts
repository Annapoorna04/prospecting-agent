import { FormControl, FormGroup } from "@angular/forms";
import { ICompanyBenefit } from "../job-post/models/job-post.model";
import { ILocation } from "../../../shared/models/shared.models";

export interface IcompanyBasicDetailsFormGroup {
  companyName: FormControl<string>;
  country: FormControl<string>;
  countryID: FormControl<number>;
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
  industryId: FormControl<number>;
  departmentId: FormControl<number>;
  industryRoleID: FormControl<number>;
  companySizeId: FormControl<number>;
  webSiteUrl: FormControl<string>;
  address: FormControl<string>;
  revenueId: FormControl<number>;
  vat: FormControl<string>;
  colorTheme: FormControl<string>;
  aboutCompany: FormControl<string>;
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
  industryRoleID: FormControl<number>;
  companySizeId: FormControl<number>;
  address: FormControl<string>;
  revenueId: FormControl<number>;
  vat: FormControl<string>;
  themeColour: FormControl<string>;
  mobileISDCode: FormControl<number>;
  mobileNumber: FormControl<string>;
  aboutCompany: FormControl<string>;
}

export interface IEditCompanyFormGroup {
  additionalDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup>;
  basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup>;
}


export interface ICompanyProfile {
  companyID: number;
  companyName: string;
  companyLogo: string;
  aboutCompany: string;
  industryID: number;
  industryRoleID: number;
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
  userID: number;
  companyProfile: ICompanyProfile;
  locations: ILocation[];
  companyBenefits: ICompanyBenefit[];
}

export interface ICompanyProfileUpdateRequest {
  userID: number;
  companyProfile: ICompanyProfile;
  locations: ILocation[];
  companyBenefits: ICompanyBenefit[];
  firstName?:string;
  lastName?:string;
  countryID?: number;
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
  fullName?: string;
}

export interface IEditCompanyUserFormGroup {
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  email: FormControl<string>;
  phoneISDCode: FormControl<number>;
  phone: FormControl<string>;
  mobileISDCode: FormControl<number>;
  mobile: FormControl<string>;
  roleName: FormControl<string>;
  isActive: FormControl<boolean>;
}

export interface ICompanyCandidate {
  firstName: string;
  lastName: string;
  mobile: string;
  email: string;
  status: string;
}
