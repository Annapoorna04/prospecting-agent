import { FormControl, FormGroup } from "@angular/forms";

export interface IInterviewerBasicDetailsFormGroup {
    userID: FormControl<number>;
    userProfileID: FormControl<number>;
    identityUserID: FormControl<string>;
    detailID: FormControl<number>;
    profilePhoto: FormControl<string>;
    firstName: FormControl<string>;
    lastName: FormControl<string>;
    countryID: FormControl<number>;
    email: FormControl<string>;
    mobileISDCode: FormControl<number>;
    mobile: FormControl<string>;
    phoneISDCode: FormControl<number>;
    phone: FormControl<string>;
    address: FormControl<string>;
    cityID: FormControl<number>;
    stateID: FormControl<number>;
    postalCode: FormControl<string>;
    resume: FormControl<string>;
    professionalSummary: FormControl<string>;
    executiveSummary: FormControl<string | null>;
    gender: FormControl<string>;
    maritalStatus: FormControl<string>;
    dateOfBirth: FormControl<Date | undefined>;
    language: FormControl<Array<string> | string>;
}