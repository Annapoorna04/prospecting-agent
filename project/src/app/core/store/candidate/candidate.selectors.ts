import { createFeatureSelector, createSelector } from "@ngrx/store";
import { ICandidateState } from "./candidate.state";
import { selectCoreState } from "../core.selectors";
import { IAppState } from "../core.state";

export const selectCurrentCandidate = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.candidates.currentCandidate
    }
)