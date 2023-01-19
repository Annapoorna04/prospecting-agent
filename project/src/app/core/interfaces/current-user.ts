export interface ICurrentUser {
    firstName: string;
    lastName: string;
    roles: string[];
    email: string;
    userId: number;
    companyId: number | null;
}
