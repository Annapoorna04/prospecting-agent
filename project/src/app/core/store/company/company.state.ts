import { ICompany } from "../../interfaces/company";

export interface ICompanyState {
    currentCompany: ICompany | null;
    associatedCompanies: ICompany[];
    allCompanies: ICompany[];
}