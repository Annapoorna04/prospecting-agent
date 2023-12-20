import { createFeatureSelector, createSelector } from "@ngrx/store";
import { coreFeatureKey } from "../core.reducer";
import { IAppState } from "../core.state";
import { ICompany } from "../../interfaces/company";

export const selectCoreState = createFeatureSelector<IAppState>(coreFeatureKey);

export const selectCompanies = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.companies  
    }
)

export const selectCurrentCompany = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.companies.currentCompany as ICompany || [];
    }
)

export const selectAssociatedCompanies = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.companies.associatedCompanies 
    }
)