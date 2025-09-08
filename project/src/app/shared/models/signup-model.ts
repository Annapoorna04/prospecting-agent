import { FormControl } from "@angular/forms";
import { ICompany } from "../../core/interfaces/company";
import { ICompanyBenefit } from "../../features/company/job-post/models/job-post.model";

export interface ISignUpRequestPayload {
    email: string;
    password: string;
    userType: string;
    countryID: number;
    companyName: string;
    firstName: string;
    lastName: string;
}

export interface ISignUpFormGroup {
    email: FormControl<string | null>,
    password: FormControl<string | null>,
    userType: FormControl<string | null>,
    countryID: FormControl<number | null>,
    companyName: FormControl<string | null>,
    firstName: FormControl<string | null>,
    lastName: FormControl<string | null>,
    confirmPassword: FormControl<string | null>,
    terms?: FormControl<boolean | null>,
    mobile: FormControl<string | null>,
    phoneISDCode: FormControl<string | null>,
}

export interface ICandidateSignUpFormGroup {
    email: FormControl<string | null>,
    phoneISDCode: FormControl<string | null>,
    mobile: FormControl<string | null>,
    password: FormControl<string | null>,
    userType: FormControl<string | null>,
    countryID: FormControl<number | null>,
    firstName: FormControl<string | null>,
    lastName: FormControl<string | null>,
    confirmPassword: FormControl<string | null>,
    terms?: FormControl<boolean | null>,
}

export interface ILoginRequestPayload {
    email: string;
    password: string;
    userType: string;
    fCMToken?: string | null;
    keyGuid: string;
}

export interface ILoginResponsePayload {
    email: string;
    expiration: string;
    firstName: string;
    lastName: string;
    message: string;
    success: boolean;
    token: string;
    userType: string[];
}

export interface ICompanyLoginResponsePayload extends ILoginResponsePayload, ICompany {

}

export interface ICompanyProfile {
    companyAddress: string;
    companyID: number;
    companyLogo: string;
    companyName: string;
    companyRevenueID: number;
    companySizeID: number;
    companyWebsiteUrl: string;
    createdBy: string;
    createdDate: Date;
    departmentID: number;
    industryID: number;
    isActive: boolean;
    isDeleted: boolean;
    modifiedBy: string;
    modifiedDate: Date;
    themeColour: string;
    vat: string;
    aboutCompany: string;
}

export interface ICompanyUser {
    countryID: number;
    createdBy: string;
    createdDate: Date;
    email: string;
    firstName: string;
    isActive: boolean;
    isDeleted: boolean;
    isVerified: boolean;
    lastname: string;
    mobile: string;
    modifiedBy: string;
    modifiedDate: Date;
    phone: string;
    userID: number;
    industryRoleID: number;
    identityUserID: string;
}
export interface ICompanyLoginResponse {
    companyProfile: ICompanyProfile,
    email: string;
    expiration: Date;
    locations: [];
    message: string;
    success: boolean;
    token: string;
    userType: string[];
    users: ICompanyUser;    
    companyBenefits: ICompanyBenefit[];
    countryID: number
    companyID: number
    firstName: string
    lastName: string
    companyName: string
    userID: number
}
