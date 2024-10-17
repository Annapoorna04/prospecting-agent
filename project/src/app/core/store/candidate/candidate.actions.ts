import { createAction, props } from "@ngrx/store";
import { ICandidate, ICandidateEmployments } from "../../interfaces/candidate";

export const setCurrentCandidateAction = createAction( '[Candidate] Set Current Candidate', props<{candidate: ICandidate}>());
export const setCurrentCandidateEmploymentsAction = createAction( '[Candidate] Set Current Candidate Employments', props<{employments: ICandidateEmployments[]}>());
export const updateCandidateAction = createAction('[Candidate] Update Current Candidate',props<{candidate:ICandidate}>());