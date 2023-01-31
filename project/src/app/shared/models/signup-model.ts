import { ICity, ICompanySize, ICountry, IIndustry, IState } from "./master-data.model";

export interface ISignUpRequestPayload {
    email: string;
    password: string;
    userType: string;
    countryId: number;
    companyName: string;
    firstName: string;
    lastName: string;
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

export interface ICompanyLoginResponsePayload<T> extends ILoginResponsePayload {
    city: ICity[];
    cityID: number;
    colour: string;
    companyAddress: string;
    companyLogoPath: string;
    companyName: string;
    companyRevenue: [];
    companyRevenueID: number;
    companySize: ICompanySize[];
    companySizeID: number;
    companyUrl: string;
    country: ICountry[];
    countryID: number;
    department: [];
    departmentID: number;
    industry: IIndustry[];
    industryID: number;
    mobileNumber: string;
    phoneNumber: string;
    postalCode: number;
    role: [];
    roleID: number;
    state: IState[];
    stateID: number;
    vat: string;
}