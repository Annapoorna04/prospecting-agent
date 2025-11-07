import { FormControl, FormGroup } from "@angular/forms";
import { ICompanyBenefit } from "../job-post/models/job-post.model";
import { ILocation, ISocialMedia } from "../../../shared/models/shared.models";

export interface IcompanyBasicDetailsFormGroup {
  companyName: FormControl<string>;
  country: FormControl<string>;
  countryID: FormControl<number>;
  email: FormControl<string>;
  firstName: FormControl<string>;
  lastName: FormControl<string>;
}

export interface ICompanyDetailsFormGroup {
  // logo: FormControl<string>;
  phoneISDCode: FormControl<number>;
  phoneNumber: FormControl<string>;
  // mobileISDCode: FormControl<number>;
  // mobileNumber: FormControl<string>;
  industryId: FormControl<number | null>;
  companySizeId: FormControl<number | null>;
  webSiteUrl: FormControl<string>;
  address: FormControl<string>;
  revenueId: FormControl<number | null>;
  vat: FormControl<string>;
  colorTheme: FormControl<string>;
  aboutCompany: FormControl<string>;
  companyLogo: FormControl<string | null>;
  companyLogoFileType: FormControl<string | null>;
}

export interface ICompanyProfileFormGroup {
  basicDetails: FormGroup<IcompanyBasicDetailsFormGroup>;
  additionalDetails: FormGroup<ICompanyDetailsFormGroup>;
}

export interface IEditCompanyAdditionalDetailsFormGroup extends IcompanyBasicDetailsFormGroup {
  companyLogo: FormControl<string>;
  companyLogoFileType: FormControl<string>;
  // mobileISDCode: FormControl<number>;
  // mobileNumber: FormControl<string>;
  webSiteUrl: FormControl<string>;
  stateId: FormControl<number>;
  cityId: FormControl<number>;
}

export interface IEditCompanyBasicDetailsFormGroup {
  phoneISDCode: FormControl<number>;
  phoneNumber: FormControl<string>;
  industryId: FormControl<number | null>;
  companySizeId: FormControl<number | null>;
  address: FormControl<string>;
  revenueId: FormControl<number>;
  vat: FormControl<string>;
  themeColour: FormControl<string>;
  // mobileISDCode: FormControl<number>;
  // mobileNumber: FormControl<string>;
  aboutCompany: FormControl<string>;
}

export interface IEditCompanyFormGroup {
  additionalDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup>;
  basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup>;
}


export interface ICompanyProfile {
  companyID: number;
  companyName: string;
  companyLogo: string | null;
  companyLogoPath?: string | null;
  phone: string | null;
  aboutCompany: string;
  industryID: number | null;
  companySizeID: number | null;
  companyWebsiteUrl: string;
  companyAddress: string;
  companyRevenueID: number | null;
  vat: string;
  themeColour: string | null;
  countryID: number | null;
  userID: number | null;
  companyCode: string | null;
  containerName: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  createdDate: Date | null;
  modifiedDate: Date | null;
}

export interface ICompanyProfileCreateRequest {
  userID?: number;
  companyProfile: ICompanyProfile;
  companyLocations: ILocation[];
  companyBenefits: ICompanyBenefit[];
  companySocialMediaLinks: ISocialMedia[];
  companyLogo: string | null,
  companyLogoFileType: string | null;
  companyID?: number | null
}

export interface ICompanyProfileUpdateRequest {
  userID?: number;
  companyProfile: ICompanyProfile;
  companyLocations: ILocation[];
  companyBenefits: ICompanyBenefit[];
  companySocialMediaLinks: ISocialMedia[];
  companyLogo: string | null,
  companyLogoFileType: string | null;
  firstName?: string;
  lastName?: string;
  countryID?: number;
}

export interface ICompanyUser {
  userID?: number;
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
  poc?: string;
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
export interface ILoginData {
  companyCode: string;
  companyID: number;
  companyName: string;
  countryID: number;
  email: string;
  firstName: string;
  isActive: boolean;
  isApproved: boolean;
  isDeletedUser: boolean;
  isEmailConfirmed: boolean;
  isSubscriptionExpired: boolean;
  isTemporaryPassword: boolean;
  isVerified: boolean;
  lastName: string;
  subscriptionExpiryDate: string;
  subscriptionID: number;
  subscriptionPlan: string;
  token: string;
  userID: number;
  userProfileID: number;
  userType: Array<string>;
  walletPoints: number;
}

interface ITimeRange {
  startTime: string;
  endTime: string;
}
export interface IAddUserAvailabilityDayTime {
  day: string;
  availabilityTimeDTO: Array<ITimeRange>;
}
export interface IAddUserAvailabilityDateTime {
  date: string;
  availabilityTimeDTO: Array<ITimeRange>;
  weeklyReset: boolean;
}

export interface ISetAvailability {
  userID: number;
  userAvailabilityDayTime: Array<IAddUserAvailabilityDayTime>;
  userAvailabilityDateTime: Array<IAddUserAvailabilityDateTime>;
  createdBy: string;
  createdDate: string;
  token: string;
  dataChangedToUtc: boolean | null;
}

export interface IGetAvailability {
  userAvailabilityDayTime?: Array<IAddUserAvailabilityDayTime>;
  userAvailabilityDateTime?: Array<IAddUserAvailabilityDateTime>;
}

export interface InterviewSchedule {
  interviewScheduleID: number;
  interviewerFeedbackID: number;
  interviewType: number;
  cityID: number;
  jobPostID: number;
  jobPostCode: string;
  inteviewDate: string;
  startTime: string;
  endTime: string;
  interviewer: string;
  interviewers: string;
  candidate: string;
  status: string | null;
  currentRound: number;
  candidateFeedbackID: number;
  interviewerID: number;
  candidateID: number;
  localTime: any,
  localDate: any,
  resheduleCount: number;
  isSpecialRound: boolean;
  joinLink?: string;
  interviewerDetails: {
    userID: number;
    name: string;
    userType: string;
  }[];
  interviewScheduledBY: number;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
  botScheduledTime?: string;
  botRemainingTime?: string;
  activeFrom?: string;
  activeUntil?: string;
  actualStartTime?: string;
  actualEndTime?: string;
}

export interface CandidateDetails {
  userID: number;
  skills: string,
  name: string;
  experience: number,
  cityID: number,
  stateID?: number,
  countryID?: number,
  timezone?: string, // Add timezone field
  source: string,
  email: string,
  profilePhoto?: string;
  phone?: string;
  appliedDate?: string;
  userSkills?: Array<{
    userSkillID: number;
    skillID: number;
    skillName: string;
    userProfileID: number;
    yearsOfExperience: number;
  }>;
}

export interface JobDetails {
  jobPostID: number,
  description: string,
  jobTypeID: number,
  title: string,
  poc: number,
  rounds: number,
  expiryDate: Date,
  createdBY: number,
  createdBYEmail: string,
  pocName: string,
  pocEmail: string,
  jobCode: string,
  createdBYName: string,
  jobPostSkills?: Array<{
    skillID: number;
    skillName: string;
    yearsOfExperience: number | null;
    isRequired: boolean;
  }>;
}

export interface CompanyFeatures {
  featureID: number,
  featureName: string
}
export interface ITopRecruiterItem {
  name: string;
  interviewCount: number;
  recruiterID: number;
  avatarUrl?: string;
}

export interface ITopRecruiterResponse {
  success: boolean;
  statusCode: number;
  data: ITopRecruiterItem[];
  message: string;
}

export interface IClientConfiguration {
  configId: number;
  clientId: number;
  paramType: string;
  paramDesc: string;
  paramValue: string;
  isActive: number;
  createdBy: string;
  modifiedBy: string;
  createdDate: string;
  modifiedDate: string;
}
