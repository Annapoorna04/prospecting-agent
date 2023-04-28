import { createAction, props } from "@ngrx/store";
import { ICandidate } from "../../interfaces/candidate";

export const setCurrentCandidateAction = createAction( '[Candidate] Set Current Candidate', props<{candidate: ICandidate}>());