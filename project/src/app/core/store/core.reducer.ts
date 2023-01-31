import { createReducer, on } from '@ngrx/store';
import { setAssociatedCompaniesAction, setCurrentCompanyAction } from './company/company.actions';
import { coreActions, setLoginUserAction } from './core.actions';
import { IAppState } from './core.state';

export const coreFeatureKey = 'core';

export const initialState: IAppState = {
    isLoading: false,
    showSidebar: false,
    user: null,
    companies: {
        currentCompany: null,
        associatedCompanies: []
    }
};

export const coreReducer = createReducer(
    initialState,
    on(coreActions.isLoading, (state: IAppState) => {
        return { ...state, isLoading: !state.isLoading }
    }),
    on(coreActions.showSidebar, (state: IAppState) => {
        return { ...state, showSidebar: !state.showSidebar }
    }),
    on(coreActions.loggedInUser, (state, props) => {
        const currentUser = props;
        return { ...state, user: currentUser };
    }),
    on(setLoginUserAction, (state, props) => {
        const currentUser = props;
        return { ...state, user: currentUser };
    }),
    on(setCurrentCompanyAction, (state, props) => ({
        ...state,
        companies: {
            ...state.companies,
            currentCompany: props
        }
    })),
    on(setAssociatedCompaniesAction, (state, props) => ({
        ...state,
        companies: {
            ...state.companies,
            associatedCompanies: props.companies
        }
    }))
);