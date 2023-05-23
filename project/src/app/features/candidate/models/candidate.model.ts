import { FormControl, FormGroup } from "@angular/forms";

export interface ICandidateBasicDetailsFormGroup {
    userID: FormControl<number>;
    userProfileID: FormControl<number>;
    identityUserID: FormControl<string>;
    detailID: FormControl<number>;
    profilePhoto: FormControl<string>;
    firstName: FormControl<string>;
    lastName: FormControl<string>;
    countryID: FormControl<string>;
    email: FormControl<string>;
    mobileISDCode: FormControl<number>;
    mobile: FormControl<string>;
    phoneISDCode: FormControl<number>;
    phone: FormControl<string>;
    address: FormControl<string>;
    cityID: FormControl<string>;
    stateID: FormControl<string>;
    postalCode: FormControl<string>;
    resume: FormControl<string>;
    professionalSummary: FormControl<string>;
    executiveSummary: FormControl<string | null>;
    gender: FormControl<string>;
    maritalStatus: FormControl<string>;
    dateOfBirth: FormControl<Date | undefined>;
    language: FormControl<Array<string> | string>;
}

export interface ICandidateSkillsFormGroup {
    // isActive: FormControl<boolean>;
    // isDeleted: FormControl<boolean>;
    userProfileID: FormControl<number>;
    skillID: FormControl<number>;
    yearsOfExperience: FormControl<number>;
}

export interface ICandidateEmploymentsFormGroup {
    userProfileID: FormControl<number>;
    userEmploymentID: FormControl<number>;
    companyName: FormControl<string>;
    jobTitle: FormControl<string>;
    employmentType: FormControl<string>;
    locationCity: FormControl<string>;
    isWorkingCurrently: FormControl<boolean>;
    startDate: FormControl<string>;
    endDate: FormControl<string>;
    industryID: FormControl<number>;
    noticePeriod: FormControl<number>;
    isBuyoutAvailable: FormControl<boolean>;
    jobDescription: FormControl<string>;
    media: FormControl<string | null>;
}

export interface ICandidateEducationsFormGroup {
    userProfileID: FormControl<number>;
    userEducationID: FormControl<number>;
    school: FormControl<string>;
    degreeID: FormControl<number>;
    fieldofStudy: FormControl<string>;
    startDate: FormControl<string>;
    endDate: FormControl<string>;
    grade: FormControl<string>;
    activities: FormControl<string>;
    description: FormControl<string>;
}

export interface ICandidateProfileFormGroup {
    basicDetails: FormGroup<ICandidateBasicDetailsFormGroup>;
    skills?: FormGroup<ICandidateSkillsFormGroup>;
    employments?: FormGroup<ICandidateEmploymentsFormGroup>;
    educations?: FormGroup<ICandidateEducationsFormGroup>;
}