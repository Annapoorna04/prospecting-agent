import { ICandidate, ICandidateEmployments } from "../../interfaces/candidate";

export interface ICandidateState {
    currentCandidate: ICandidate | null;
    employments: ICandidateEmployments[];
}