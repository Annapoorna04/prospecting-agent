export interface ICurrentUser {
    firstName: string;
    lastName: string;
    roles: string[];
    email: string;
    userType: string;
    companyID: number | null;
}
