import { createReducer, on } from '@ngrx/store';
import { ICurrentUser } from '../interfaces/current-user';
import { coreActions, setLoginUserAction } from './core.actions';

export interface IAppState {
    isLoading: boolean;
    showSidebar: boolean;
    user: ICurrentUser | null;
};

export const initialState: IAppState = {
    isLoading: false,
    showSidebar: false,
    user: null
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
    })
);