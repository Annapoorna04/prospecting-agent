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
    token: string;
    expiration: string;
    message: string;
    success: boolean;
    userType: string[];
}