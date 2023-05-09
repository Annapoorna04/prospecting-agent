import { state } from '@angular/animations';
import { createReducer, on } from '@ngrx/store';
import { setAllCompaniesAction, setAssociatedCompaniesAction, setCurrentCompanyAction } from './company/company.actions';
import { coreActions, logOutUserAction, setCurrentSessionAction, setLoginUserAction } from './core.actions';
import { IAppState } from './core.state';
import { loadCountriesAction, loadDepartmentsAction, loadIndustriesAction, loadMasterDataAction } from './master-data/master-data.actions';
import { setCurrentCandidateAction } from './candidate/candidate.actions';
import { setCurrentInterviewerAction } from './interviewer/interviewer.actions';

export const coreFeatureKey = 'core';

export const initialState: IAppState = {
    isLoading: false,
    showSidebar: false,
    currentSession: null,
    user: null,
    companies: {
        currentCompany: null,
        associatedCompanies: [],
        allCompanies: []
    },
    candidates: {
        currentCandidate: null
    },
    interviewers: {
        currentInterviewer: null
    },
    masterData: null
};

export const coreReducer = createReducer(
    initialState,
    on(coreActions.isLoading, (state: IAppState) => {
        return { ...state, isLoading: !state.isLoading }
    }),
    on(coreActions.showSidebar, (state: IAppState) => {
        return { ...state, showSidebar: !state.showSidebar }
    }),
    on(setCurrentSessionAction, (state, props) => ({
        ...state,
        currentSession: props.session
    })),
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
            currentCompany: props.company
        }
    })),
    on(setAssociatedCompaniesAction, (state, props) => ({
        ...state,
        companies: {
            ...state.companies,
            associatedCompanies: props.companies
        }
    })),
    on(setAllCompaniesAction, (state, props) => ({
        ...state,
        companies: {
            ...state.companies,
            allCompanies: props.companies
        }
    })),
    on(logOutUserAction, (state) => ({
        ...state,
        user: null,
        companies: {
            currentCompany: null,
            associatedCompanies: [],
            allCompanies: []
        },
        candidates: {
            currentCandidate: null
        },
        masterData: null
    })),
    on(loadCountriesAction, (state, props) => ({
        ...state,
        masterData: {
            ...state.masterData,
            countries: props.countries
        }
    })),
    on(loadIndustriesAction, (state, props) => ({
        ...state,
        masterData: {
            ...state.masterData,
            industries: props.industries
        }
    })),
    on(loadDepartmentsAction, (state, props) => ({
        ...state,
        masterData: {
            ...state.masterData,
            departments: props.departments
        }
    })),
    on(loadMasterDataAction, (state, props) => ({
        ...state,
        masterData: props.masterData
    })),
    on(setCurrentCandidateAction, (state, props) => ({
        ...state,
        candidates: {
            ...state.candidates,
            currentCandidate: props.candidate
        }
    })),
    on(setCurrentInterviewerAction, (state, props) => ({
        ...state,
        interviewers: {
            ...state.interviewers,
            currentInterviewer: props.interviewer
        }
    }))
);