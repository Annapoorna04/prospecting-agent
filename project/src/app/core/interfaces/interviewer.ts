export interface IInterviewer {
    detailID: number;
    gender: string;
    maritalStatus: string;
    dateOfBirth: string;
    language: string;
    userProfileID:  number;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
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