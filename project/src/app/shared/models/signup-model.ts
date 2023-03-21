import { FormControl } from "@angular/forms";
import { ICompany } from "src/app/core/interfaces/company";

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
}

export interface ILoginRequestPayload {
    email: string;
    password: string;
    userType: string;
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
    roleID: number;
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
    mobile: number;
    modifiedBy: string;
    modifiedDate: Date;
    phone: string;
    userID: number;
    industryRoleID: number;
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
    
}

export const testLoginResponse: ICompanyLoginResponse = {
    companyProfile: {
        companyAddress: '',
        companyID: 0,
        companyLogo: '',
        companyName: '',
        companyRevenueID: 0,
        companySizeID: 0,
        companyWebsiteUrl: '',
        createdBy: '',
        createdDate: new Date(),
        departmentID: 0,
        industryID: 0,
        isActive: true,
        isDeleted: false,
        modifiedBy: '',
        modifiedDate: new Date(),
        roleID: 0,
        themeColour: '',
        vat: '',
        aboutCompany: ''        
    },
    email: "balajiv@scadea.com",
    expiration: new Date(),
    locations: [],
    message: '',
    success: true,
    token: '',
    userType: [],
    users: {
        countryID: 101,
        createdBy: "balajiv@scadea.com",
        createdDate: new Date(),
        email: 'balajiv@scadea.com',
        firstName: 'Balaji',
        isActive: true,
        isDeleted: false,
        isVerified: false,
        lastname: 'V',
        mobile: 0,
        modifiedBy: '',
        modifiedDate: new Date(),
        phone: 'NA',
        userID: 9,
        industryRoleID: 2
    }
}