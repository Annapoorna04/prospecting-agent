import { ICurrentUser } from "../interfaces/current-user";
import { ICandidateState } from "./candidate/candidate.state";
import { ICompanyState } from "./company/company.state";
import { IInterviewerState } from "./interviewer/interviewer.state";
import { IMasterDataState } from "./master-data/master-data.state";

export interface IAppState {
    isLoading: boolean;
    showSidebar: boolean;
    currentSession: string | null;
    user: ICurrentUser | null;
    companies: ICompanyState;
    candidates: ICandidateState;
    interviewers: IInterviewerState;
    masterData: IMasterDataState | null;
}