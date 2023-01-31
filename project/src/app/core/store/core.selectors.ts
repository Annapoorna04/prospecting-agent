import { createSelector, createFeatureSelector } from '@ngrx/store';
import { IAppState } from './core.reducer';

export const selectCoreState = createFeatureSelector<IAppState>('core');

export const selectisLoading = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.isLoading
    }
)

export const selectShowSidebar = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.showSidebar
    }
)

export const selectLoggedInUser = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.user
    }
)

export const selectLoggedInUserEmail = createSelector(
    selectCoreState,
    (state: IAppState) => {
        return state.user?.email
    }
)

export const selectLoggedInUserName = createSelector(
    selectCoreState,
    (state: IAppState) => {
            return state.user 
                ? `${state.user?.firstName} ${state.user?.lastName}` 
                : '';
    } 
)