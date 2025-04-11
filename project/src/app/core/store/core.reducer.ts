import { createReducer, on } from '@ngrx/store';
import { addCompanyBenefits, removeCompanyBenefit, setAllCompaniesAction, setAssociatedCompaniesAction, setCurrentCompanyAction, updateCompanyBenefit } from './company/company.actions';
import { coreActions, logOutUserAction, setCurrentSessionAction, setLoginUserAction, updateUserData } from './core.actions';
import { IAppState } from './core.state';
import { addSkillsAction, loadCountriesAction, loadDepartmentsAction, loadIndustriesAction, loadMasterDataAction } from './master-data/master-data.actions';
import { setCurrentCandidateAction, setCurrentCandidateEmploymentsAction, updateCandidateAction } from './candidate/candidate.actions';
import { setCurrentInterviewerAction } from './interviewer/interviewer.actions';
import { getDefaultCompany } from '../interfaces/company';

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
        currentCandidate: null,
        employments: []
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
    on(updateUserData, (state, props) => {
        return { ...state, user: props.updateduser };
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
            currentCandidate: null,
            employments: []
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
    on(updateCandidateAction, (state, props) => ({
        ...state,
        candidates: {
            ...state.candidates,
            currentCandidate: props.candidate
        }
    })),
    on(setCurrentCandidateEmploymentsAction, (state, props) => ({
        ...state,
        candidates: {
            ...state.candidates,
            employments: props.employments
        }
    })),
    on(setCurrentInterviewerAction, (state, props) => ({
        ...state,
        interviewers: {
            ...state.interviewers,
            currentInterviewer: props.interviewer
        }
    })),
    on(addCompanyBenefits, (state, props) => {
        let benefits = state.companies.currentCompany?.benefits ?? [];
        benefits = benefits.concat(props.benefits);
        benefits = benefits.sort((a, b) => a.benefitID > b.benefitID ? 1 : -1)
        return {
            ...state,
            companies: {
                ...state.companies,
                currentCompany: {
                    ...state.companies.currentCompany ?? getDefaultCompany(),
                    benefits
                }
            }
        }
    }),
    on(updateCompanyBenefit, (state, props) => {
        let benefits = state.companies.currentCompany?.benefits?.filter(f => f.benefitID !== props.benefit.benefitID) ?? [];
        benefits.push(props.benefit);
        benefits = benefits.sort((a, b) => a.benefitID > b.benefitID ? 1 : -1)
        return {
            ...state,
            companies: {
                ...state.companies,
                currentCompany: {
                    ...state.companies.currentCompany ?? getDefaultCompany(),
                    benefits
                }
            }
        }
    }),
    on(removeCompanyBenefit, (state, props) => {
        let benefits = state.companies.currentCompany?.benefits?.filter(f => f.benefitID !== props.benefitId) ?? [];
        return {
            ...state,
            companies: {
                ...state.companies,
                currentCompany: {
                    ...state.companies.currentCompany ?? getDefaultCompany(),
                    benefits
                }
            }
        }
    }),

    on(addSkillsAction, (state, props) => ({
        ...state,
        masterData: {
            ...state.masterData,
            skills: props.skills
        }
    })),
);