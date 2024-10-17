import { createSelector } from "@ngrx/store";
import { selectCoreState } from "../core.selectors";
import { IAppState } from "../core.state";

export const selectCurrentInterviewer = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.interviewers.currentInterviewer
    }
)