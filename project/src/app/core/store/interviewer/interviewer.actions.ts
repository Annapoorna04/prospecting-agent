import { createAction, props } from "@ngrx/store";
import { IInterviewer } from "../../interfaces/interviewer";

export const setCurrentInterviewerAction = createAction( '[Interviewer] Set Current Interviewer', props<{interviewer: IInterviewer}>());