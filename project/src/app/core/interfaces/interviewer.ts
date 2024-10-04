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