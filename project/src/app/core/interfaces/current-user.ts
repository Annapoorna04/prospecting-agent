export interface ICurrentUser {
    firstName: string;
    lastname: string;
    roles: string[];
    email: string;
    userType: string;
    companyID: number | null;
    userID?: number;
    countryID?: number;
    isActive?: boolean;
    isDeleted?: boolean;
    isVerified?: boolean;
    phone?: string;
    mobile?: string;
    industryRoleID?: number;
    identityUserID?: string;
}
