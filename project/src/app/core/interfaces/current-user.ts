export interface ICurrentUser {
    firstName: string;
    lastname: string;
    roles: string[];
    email: string;
    userType: string;
    companyID: number | null;
    userID?: number;
}
