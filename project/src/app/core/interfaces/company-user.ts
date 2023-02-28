export interface CompanyUser {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    designation: string;
    department: string;
    role: string;
    status: string;
    access: Array<string>;
}
