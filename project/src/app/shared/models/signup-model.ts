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