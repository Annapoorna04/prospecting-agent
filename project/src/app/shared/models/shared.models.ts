import { FormControl } from "@angular/forms";

export interface ILocation {
    locationID?: number | null;
    countryID: number | null;
    stateID: number | null;
    cityID: number | null;
    zipCode: string | null;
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