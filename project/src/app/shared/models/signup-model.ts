export interface ISignUpRequestPayload {
    email: string;
    password: string;
    userType: string;
}

export interface ILoginRequestPayload {
    username: string;
    password: string;
}

export interface ILoginResponsePayload {
    email: string;
    token: string;
    expiration: string;
    message: string;
    success: boolean;
    userType: string[];
}