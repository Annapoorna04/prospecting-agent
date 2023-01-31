import { ICompany } from "../interfaces/company";
import { ICurrentUser } from "../interfaces/current-user";
import { ICompanyState } from "./company/company.state";

export interface IAppState {
    isLoading: boolean;
    showSidebar: boolean;
    user: ICurrentUser | null;
    companies: ICompanyState
}