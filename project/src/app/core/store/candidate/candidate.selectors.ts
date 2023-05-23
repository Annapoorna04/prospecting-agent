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

export const selectCurrentCandidateInfo = createSelector(
    selectCoreState,
    (state: IAppState) => {
        const info = {
            firstName: state.user?.firstName,
            lastName: state.user?.lastname,
            email: state.candidates.currentCandidate?.email,
            country: state.masterData?.countries?.find(el => el.countryID === Number(state.candidates.currentCandidate?.countryID)),
            city: state.masterData?.cities?.find(el => el.cityID === Number(state.candidates.currentCandidate?.cityID))
        };
        return info;
    }
)

export const selectCandidateEmployments = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.candidates.employments
    }
)