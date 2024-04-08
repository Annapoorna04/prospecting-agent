// export interface IInterviewer {
//     detailID: number;
//     userProfileID: number;
//     email: string;
//     firstName: string;
//     lastname: string;
//     mobile: string;
//     phone: string;
//     countryID: number;
//     stateID: number;
//     address: string;
//     postalCode: string;
//     cityID: number;
//     gender: string;
//     maritalStatus: string;
//     dateOfBirth: string;
//     language: string;
//     professionalSummary: string;
//     executiveSummary: string;
//     profilePhoto: string;
//     resume: string;
//     createdBy?: string;
//     createdDate?: string;
//     modifiedBy?: string;
//     modifiedDate?: string;
//     isActive?: boolean;
//     isDeleted?: boolean;
// }
interface IUser {
    userID: number;
    identityUserID: string;
    email: string;
    firstName: string;
    lastname: string;
    phone: string;
    mobile: string;
    countryID: number;
    isVerified: boolean;
    containerName: string;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}
interface IRole {
    roleID: number;
    roleName: string;
    isActive: boolean;
    isDeleted: boolean;
}
export interface IInterviewer {
    user: IUser;
    roles: Array<IRole>;
    email: string;
    userType: Array<string>;
    token: string;
    expiration: string;
    isEmailConfirmed: true;
    isTemporaryPassword: false;
}