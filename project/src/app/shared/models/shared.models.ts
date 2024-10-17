import { FormControl } from "@angular/forms";

export interface ILocation {
    companyLocationID?: number | null;
    companyID: number | null;
    countryID: number | null;
    stateID: number | null;
    cityID: number | null;
    streetAddress: string | null;
    zipCode: string | null;
    isPrimary: boolean;
}

export interface IChangePassword {
    email: string;
    oldPassword: string;
    newPassword: string;
    confirmNewPassword: string;
}

export interface IChangePasswordFormGroup {
    email: FormControl<string>;
    oldPassword: FormControl<string>;
    newPassword: FormControl<string>;
    confirmNewPassword: FormControl<string>;
}

export interface IChangePasswordForm {
    email: string;
    oldPassword: string;
    newPassword: string;
    confirmNewPassword: string;
}

export interface ISocialMedia {
    companySocialMediaLinksID: number;
    companyID: number;
    socialMediaID: number;
    socialMediaLink: string;
    createdBy: string | null;
    createdDate: Date | null;
    modifiedBy: string | null;
    modifiedDate: Date | null;
    isActive: boolean;
    isDeleted: boolean;
}

export interface IResetPasswordForm {
    password: string;
    confirmPassword: string;
    email: string;
    token: string;
}

export interface IResetPasswordFormGroup {
    password: string;
    confirmPassword: string;
    email: FormControl<string>;
    token: FormControl<string>;
}

export interface IForgotPasswordForm {
    email: string;
}
