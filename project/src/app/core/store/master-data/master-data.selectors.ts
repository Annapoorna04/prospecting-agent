import { createFeatureSelector, createSelector } from "@ngrx/store";
import { coreFeatureKey } from "../core.reducer";
import { IAppState } from "../core.state";
import { IMasterData } from "../../../shared/models/master-data.model";

export const selectCoreState = createFeatureSelector<IAppState>(coreFeatureKey);

export const selectMasterData = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.masterData as IMasterData || [];
    }
)

export const selectCountries = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.masterData?.countries
    }
)


export const selectCountryById = (countryId: number) => createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.masterData?.countries?.find(c => c.countryID === countryId)
    }
)

export const selectIndustries = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.masterData?.industries
    }
)

export const selectDepartments = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.masterData?.departments
    }
)