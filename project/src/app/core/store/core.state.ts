import { ICurrentUser } from "../interfaces/current-user";
import { ICompanyState } from "./company/company.state";
import { IMasterDataState } from "./master-data/master-data.state";

export interface IAppState {
    isLoading: boolean;
    showSidebar: boolean;
    user: ICurrentUser | null;
    companies: ICompanyState;
    masterData: IMasterDataState | null;
}