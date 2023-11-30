export interface IInterviewer {
    detailID: number;
    userProfileID: number;
    email: string;
    firstName: string;
    lastname: string;
    mobile: string;
    phone: string;
    countryID: number;
    stateID: number;
    address: string;
    postalCode: string;
    cityID: number;
    gender: string;
    maritalStatus: string;
    dateOfBirth: string;
    language: string;
    professionalSummary: string;
    executiveSummary: string;
    profilePhoto: string;
    resume: string;
    createdBy?: string;
    createdDate?: string;
    modifiedBy?: string;
    modifiedDate?: string;
    isActive?: boolean;
    isDeleted?: boolean;
}